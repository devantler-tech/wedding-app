import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema.js';

let _db: NodePgDatabase<typeof schema> | undefined;

export function getDb(): NodePgDatabase<typeof schema> {
	if (!_db) {
		const connectionString = process.env.DATABASE_URL;
		if (!connectionString && process.env.DEV_SKIP_AUTH !== 'true') {
			throw new Error('DATABASE_URL environment variable is required');
		}
		const pool = new pg.Pool({
			...(connectionString ? { connectionString } : {})
		});
		// A database restart ends every connection, and an 'error' event nobody
		// handles ends the process. The pool reports idle connections; one in use
		// reports itself, and its query fails with the same error anyway. The error
		// object holds the connection's details, so only its message is logged.
		pool.on('error', (err) => console.error('Lost an idle database connection:', err.message));
		pool.on('connect', (client) => client.on('error', () => {}));
		_db = drizzle(pool, { schema });
	}
	return _db;
}

// Re-export for backward compat — lazy initialized on first access
export const db = new Proxy({} as NodePgDatabase<typeof schema>, {
	get(_target, prop) {
		return (getDb() as unknown as Record<string | symbol, unknown>)[prop];
	}
});
