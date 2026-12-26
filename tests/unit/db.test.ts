import { EventEmitter, once } from 'node:events';
import type { Socket } from 'node:net';
import type { PoolConfig } from 'pg';
import { beforeEach, expect, test, vi } from 'vitest';

const { pools } = vi.hoisted(() => ({
	pools: [] as (EventEmitter & { config: PoolConfig })[]
}));

vi.mock('pg', async () => {
	const { EventEmitter } = await import('node:events');
	class Pool extends EventEmitter {
		constructor(readonly config: PoolConfig) {
			super();
			pools.push(this);
		}
	}
	return { default: { Pool } };
});

async function openPool() {
	const { getDb } = await import('../../src/lib/server/db.js');
	getDb();
	expect(pools).toHaveLength(1);
	return pools[0];
}

beforeEach(() => {
	vi.resetModules();
	vi.restoreAllMocks();
	vi.stubEnv('DATABASE_URL', 'postgres://localhost/unused');
	pools.length = 0;
});

test('a lost connection does not end the process, and its details stay out of the log', async () => {
	const log = vi.spyOn(console, 'error').mockImplementation(() => {});
	const pool = await openPool();
	const lost = Object.assign(new Error('terminating connection'), {
		client: { password: 'not-for-the-log' }
	});

	// Twice: a second restart must not end the process either.
	pool.emit('error', lost);
	pool.emit('error', lost);
	const line = ['Lost an idle database connection:', 'terminating connection'];
	expect(log.mock.calls).toEqual([line, line]);

	const inUse = new EventEmitter();
	pool.emit('connect', inUse);
	expect(() => inUse.emit('error', lost)).not.toThrow();
	expect(log).toHaveBeenCalledTimes(2);
});

test('a database that does not answer gives an error instead of an endless wait', async () => {
	const { config } = await openPool();
	const socket = (config.stream as unknown as () => Socket)();

	expect(config.connectionTimeoutMillis).toBe(5_000);
	// An idle connection must be closed before it can look like a silent one.
	expect(socket.timeout).toBeGreaterThan(Number(config.idleTimeoutMillis));

	const failed = once(socket, 'error');
	socket.emit('timeout');
	expect((await failed)[0].message).toBe('The database did not answer in time');
	expect(socket.destroyed).toBe(true);
});

test('an abandoned transaction does not keep its lock', async () => {
	const { config } = await openPool();

	expect(config.idle_in_transaction_session_timeout).toBe(30_000);
});

test.each([
	['begin', ['begin'], [true]],
	['select 1', ['begin', 'select 1', 'rollback'], [true]],
	['nothing', ['begin', 'select 1', 'commit'], []]
])('work runs in a transaction and gives its connection back when %s fails', async (failing, sent, released) => {
	const queries: string[] = [];
	const release = vi.fn();
	const query = async ({ text }: { text: string }) => {
		queries.push(text);
		if (text === failing) throw new Error('lost');
		return { rows: [] };
	};
	const pool = await openPool();
	Object.assign(pool, { connect: async () => ({ query, release }) });
	const { inTransaction } = await import('../../src/lib/server/db.js');

	await Promise.allSettled([inTransaction((tx) => tx.execute('select 1'))]);

	expect(queries).toEqual(sent);
	expect(release.mock.calls).toEqual([released]);
});
