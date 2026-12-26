import { randomBytes } from 'node:crypto';
import { sql } from 'drizzle-orm';
import { inTransaction } from './db.js';
import { guestPairs, guests } from './schema.js';

// Made up, for development and tests.
export const GUEST_PAIRS = [
	'Anker og Bodil',
	'Dagny og Ejnar',
	'Folmer og Grethe Marie',
	'Hjalmar og Ingeborg',
	'Jytte Sofie',
	'Kaj og Lilly',
	'Magda',
	'Norma og Oluf',
	'Petra og Rigmor',
	'Svend og Thyra',
	'Norma og Uffe',
	'Valborg og Werner',
	'Petra og Yrsa'
];

function generateCode(): string {
	const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
	// Rejection sampling avoids modulo bias from uneven byte→char mapping
	const maxValid = Math.floor(256 / chars.length) * chars.length;
	let code = '';
	while (code.length < 6) {
		for (const byte of randomBytes(6)) {
			if (byte < maxValid && code.length < 6) {
				code += chars[byte % chars.length];
			}
		}
	}
	return code;
}

export function parseGuestNames(pairName: string): string[] {
	if (pairName.includes(' og ')) {
		return pairName.split(' og ').map((n) => n.trim());
	}
	return [pairName.trim()];
}

// Unique key for pg_advisory_xact_lock — chosen arbitrarily, must not
// collide with other advisory locks used elsewhere in the application.
const SEED_LOCK_ID = 73917;

export async function runSeed(): Promise<void> {
	await inTransaction(async (tx) => {
		// Advisory lock serializes seeding across concurrent replicas
		await tx.execute(sql`SELECT pg_advisory_xact_lock(${SEED_LOCK_ID})`);

		const existing = await tx.select().from(guestPairs).limit(1);
		if (existing.length > 0) {
			console.log('🌱 Seed data already exists, skipping.');
			return;
		}

		// Made-up guests must never appear on the real site.
		if (process.env.NODE_ENV === 'production') {
			throw new Error('The database has no guests. Restore them from the backup.');
		}

		console.log('🌱 Seeding database...');

		for (const pairName of GUEST_PAIRS) {
			const code = generateCode();
			const [pair] = await tx
				.insert(guestPairs)
				.values({ code, name: pairName })
				.returning();

			const names = parseGuestNames(pairName);
			for (const name of names) {
				await tx.insert(guests).values({ guestPairId: pair.id, name });
			}

			console.log(`  ✅ ${pairName} → [code hidden]`);
		}

		console.log('✨ Seeding complete!');
	});
}

// CLI entrypoint
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'))) {
	runSeed()
		.then(() => process.exit(0))
		.catch((err) => {
			console.error('❌ Seed failed:', err);
			process.exit(1);
		});
}
