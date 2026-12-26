import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { withConnection } from './db.js';

export async function runMigrations(): Promise<void> {
	await withConnection((db) => migrate(db, { migrationsFolder: './drizzle' }));
}
