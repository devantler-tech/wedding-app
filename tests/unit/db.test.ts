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

test('a lost idle connection is logged without its details and does not end the process', async () => {
	vi.stubEnv('DATABASE_URL', 'postgres://localhost/unused');
	const log = vi.spyOn(console, 'error').mockImplementation(() => {});
	const { getDb } = await import('../../src/lib/server/db.js');
	getDb();
	const lost = Object.assign(new Error('terminating connection'), {
		client: { password: 'not-for-the-log' }
	});

	expect(pools).toHaveLength(1);
	expect(() => pools[0].emit('error', lost)).not.toThrow();
	expect(log.mock.calls).toEqual([
		['Lost an idle database connection:', 'terminating connection']
	]);
});
