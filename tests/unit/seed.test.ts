import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const { database } = vi.hoisted(() => ({
	database: { pairs: [] as { name: string }[], inserted: [] as unknown[] }
}));

vi.mock('../../src/lib/server/db.js', () => {
	const tx = {
		execute: async () => {},
		select: () => ({ from: () => ({ limit: async (n: number) => database.pairs.slice(0, n) }) }),
		insert: () => ({
			values: (row: unknown) => {
				database.inserted.push(row);
				return { returning: async () => [{ id: database.inserted.length }] };
			}
		})
	};
	return { inTransaction: (run: (t: typeof tx) => Promise<void>) => run(tx) };
});

import { GUEST_PAIRS, parseGuestNames, runSeed } from '../../src/lib/server/seed.js';

beforeEach(() => {
	database.pairs = [];
	database.inserted = [];
	vi.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
	vi.unstubAllEnvs();
	vi.restoreAllMocks();
});

test.each(['production', 'development'])('leaves existing guests alone in %s', async (mode) => {
	vi.stubEnv('NODE_ENV', mode);
	database.pairs = [{ name: 'Already here' }];

	await runSeed();

	expect(database.inserted).toEqual([]);
});

test('never fills an empty production database', async () => {
	vi.stubEnv('NODE_ENV', 'production');

	await expect(runSeed()).rejects.toThrow('Restore them from the backup');
	expect(database.inserted).toEqual([]);
});

test('fills an empty development database', async () => {
	vi.stubEnv('NODE_ENV', 'development');

	await runSeed();

	expect(database.inserted).toHaveLength(
		GUEST_PAIRS.length + GUEST_PAIRS.flatMap(parseGuestNames).length
	);
});

test('every migration has its file and keeps the time that marks it as applied', () => {
	const { entries } = JSON.parse(readFileSync('drizzle/meta/_journal.json', 'utf8')) as {
		entries: { tag: string; when: number }[];
	};

	// Databases remember a migration by its time only. Another time could run it again.
	expect(entries.slice(0, 3).map(({ when }) => when)).toEqual([
		1778009611541, 1778362292000, 1778315582035
	]);
	expect(entries.every(({ tag }) => existsSync(`drizzle/${tag}.sql`))).toBe(true);
	expect(readdirSync('drizzle').filter((file) => file.endsWith('.sql'))).toHaveLength(entries.length);
});
