import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Socket } from 'node:net';
import pg from 'pg';
import * as schema from './schema.js';

// How long a guest waits for a database that does not answer, for example because
// its server is gone. Without these limits the page shows nothing at all, and the
// stuck connections stay in use after another database copy has taken over.
const CONNECT_TIMEOUT_MS = 5_000;
// Longer than the pool keeps an idle connection (10 seconds), so only a
// connection that waits for an answer reaches it.
const SILENCE_TIMEOUT_MS = 15_000;
// The database drops a transaction whose app has disappeared after this long.
// Otherwise it keeps its lock for hours, and those guests can't save again.
const ABANDONED_TIMEOUT_MS = 30_000;

function createSocket(): Socket {
	const socket = new Socket();
	return socket.setTimeout(SILENCE_TIMEOUT_MS, () =>
		socket.destroy(new Error('The database did not answer in time'))
	);
}

type Database = NodePgDatabase<typeof schema>;
type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];

let _pool: pg.Pool | undefined;
let _db: Database | undefined;

function getPool(): pg.Pool {
	if (!_pool) {
		const connectionString = process.env.DATABASE_URL;
		if (!connectionString && process.env.DEV_SKIP_AUTH !== 'true') {
			throw new Error('DATABASE_URL environment variable is required');
		}
		const pool = new pg.Pool({
			...(connectionString ? { connectionString } : {}),
			connectionTimeoutMillis: CONNECT_TIMEOUT_MS,
			idleTimeoutMillis: 10_000,
			idle_in_transaction_session_timeout: ABANDONED_TIMEOUT_MS,
			stream: createSocket
		});
		// A database restart ends every connection, and an 'error' event nobody
		// handles ends the process. The pool reports idle connections; one in use
		// reports itself, and its query fails with the same error anyway. The error
		// object holds the connection's details, so only its message is logged.
		pool.on('error', (err) => console.error('Lost an idle database connection:', err.message));
		pool.on('connect', (client) => client.on('error', () => {}));
		_pool = pool;
	}
	return _pool;
}

export function getDb(): Database {
	_db ??= drizzle(getPool(), { schema });
	return _db;
}

/**
 * Runs work on one connection and always gives it back.
 */
export async function withConnection<T>(run: (db: Database) => Promise<T>): Promise<T> {
	const client = await getPool().connect();
	try {
		const result = await run(drizzle(client, { schema }));
		client.release();
		return result;
	} catch (err) {
		client.release(true);
		throw err;
	}
}

/**
 * Use this instead of `db.transaction`, which never gives a connection back when
 * it is lost before the transaction has begun.
 */
export function inTransaction<T>(run: (tx: Transaction) => Promise<T>): Promise<T> {
	return withConnection((db) => db.transaction(run));
}

// Re-export for backward compat — lazy initialized on first access
export const db = new Proxy({} as NodePgDatabase<typeof schema>, {
	get(_target, prop) {
		return (getDb() as unknown as Record<string | symbol, unknown>)[prop];
	}
});
