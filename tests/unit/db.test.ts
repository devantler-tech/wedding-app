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

test.each([
	['fails', async () => Promise.reject(new Error('lost')), [true]],
	['succeeds', async () => 'saved', []]
])('gives the connection back when the work %s', async (_, run, released) => {
	const release = vi.fn();
	const pool = await openPool();
	Object.assign(pool, { connect: async () => ({ release }) });
	const { withConnection } = await import('../../src/lib/server/db.js');

	await Promise.allSettled([withConnection(run)]);

	expect(release.mock.calls).toEqual([released]);
});
