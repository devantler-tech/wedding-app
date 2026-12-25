import type { Cookies } from '@sveltejs/kit';
import { afterEach, expect, test, vi } from 'vitest';
import { GUEST_PAIRS, parseGuestNames } from '#lib/server/seed.js';
import { load } from '../../src/routes/admin/preview/+page.server.js';

const { env, db } = vi.hoisted(() => ({
	env: {} as Record<string, string | undefined>,
	// Touching the database in any way fails the test.
	db: new Proxy({}, { get: (_, name) => { throw new Error(`the preview used db.${String(name)}`); } })
}));

vi.mock('#lib/server/env.js', () => ({ env }));
vi.mock('#lib/server/db.js', () => ({ db }));
vi.mock('#lib/server/auth.js', () => ({ getAdminSession: async (id: string) => id === 'admin-1' }));

async function preview(query = '') {
	const cookies = { get: (name: string) => ({ admin_session: 'admin-1', session: 'guest-1' })[name] };
	return load({
		cookies: cookies as unknown as Cookies,
		url: new URL(`http://localhost/admin/preview${query}`)
	} as Parameters<typeof load>[0]);
}

afterEach(() => {
	delete env.RSVP_DEADLINE;
});

test('shows made-up guests, also with a guest session in the same browser', async () => {
	const { guestPair, guests, booking } = await preview();

	expect(guestPair).toEqual({ name: 'Gæst Eksempel og Ledsager Eksempel' });
	expect(guests.map(({ name }) => name)).toEqual(['Gæst Eksempel', 'Ledsager Eksempel']);
	expect(booking).toBeNull();
	// Database ids are positive, so a made-up guest can never match a row.
	for (const { id, name } of guests) {
		expect(id).toBeLessThan(0);
		expect(GUEST_PAIRS.flatMap(parseGuestNames)).not.toContain(name);
	}
});

test('can show a single guest', async () => {
	const { guestPair, guests } = await preview('?gaester=1');

	expect(guestPair.name).toBe('Gæst Eksempel');
	expect(guests).toHaveLength(1);
});

test('follows the real deadline until the answers are switched', async () => {
	expect((await preview()).rsvpClosed).toBe(false);
	expect((await preview('?svar=lukket')).rsvpClosed).toBe(true);

	env.RSVP_DEADLINE = '2020-01-01';
	expect((await preview()).rsvpClosed).toBe(true);
	expect((await preview('?svar=aaben')).rsvpClosed).toBe(false);
});
