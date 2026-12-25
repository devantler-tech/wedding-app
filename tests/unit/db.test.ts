import { EventEmitter } from 'node:events';
import { expect, test, vi } from 'vitest';

const { pools } = vi.hoisted(() => ({ pools: [] as EventEmitter[] }));

vi.mock('pg', async () => {
	const { EventEmitter } = await import('node:events');
	class Pool extends EventEmitter {
		constructor() {
			super();
			pools.push(this);
		}
	}
	return { default: { Pool } };
});

test('a lost connection does not end the process, and its details stay out of the log', async () => {
	vi.stubEnv('DATABASE_URL', 'postgres://localhost/unused');
	const log = vi.spyOn(console, 'error').mockImplementation(() => {});
	const { getDb } = await import('../../src/lib/server/db.js');
	getDb();
	const lost = Object.assign(new Error('terminating connection'), {
		client: { password: 'not-for-the-log' }
	});

	expect(pools).toHaveLength(1);
	// Twice: a second restart must not end the process either.
	pools[0].emit('error', lost);
	pools[0].emit('error', lost);
	const line = ['Lost an idle database connection:', 'terminating connection'];
	expect(log.mock.calls).toEqual([line, line]);

	const inUse = new EventEmitter();
	pools[0].emit('connect', inUse);
	expect(() => inUse.emit('error', lost)).not.toThrow();
	expect(log).toHaveBeenCalledTimes(2);
});
