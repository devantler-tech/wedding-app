import { siteInfo } from '#lib/server/site-info.js';
import { requireAdminSession } from '#lib/server/validate-session.js';
import type { PageServerLoad } from './$types.js';

// Made up, and never from the database or the guest list.
const NAMES = ['Gæst Eksempel', 'Ledsager Eksempel'];

export const load = (async ({ cookies, url }) => {
	await requireAdminSession(cookies);

	const info = siteInfo();
	const names = url.searchParams.get('gaester') === '1' ? NAMES.slice(0, 1) : NAMES;
	const answers = url.searchParams.get('svar');

	return {
		...info,
		guestPair: { name: names.join(' og ') },
		guests: names.map((name, i) => ({
			id: -1 - i,
			name,
			attending: null,
			dietaryNotes: null
		})),
		booking: null,
		rsvpClosed: answers ? answers === 'lukket' : info.rsvpClosed
	};
}) satisfies PageServerLoad;
