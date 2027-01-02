import type { Cookies } from '@sveltejs/kit';
import { expect, test, vi } from 'vitest';

vi.mock('#lib/server/env.js', () => ({ env: {} }));
vi.mock('#lib/server/auth.js', () => ({
	getAdminSession: async (id: string) => id === 'admin-1',
	getSession: async (id: string) => (id === 'guest-1' ? { guestPairId: 1 } : null),
	validateCode: vi.fn(),
	createSession: vi.fn(),
	validateAdminCode: vi.fn(),
	createAdminSession: vi.fn()
}));

import { load } from '../../src/routes/login/+page.server.js';

test.each([
	['a guest goes to the guest page', '/login', { session: 'guest-1' }, '/'],
	['an admin goes to the overview', '/login?admin', { admin_session: 'admin-1' }, '/admin'],
	[
		'an admin whose session ended signs in again, also with a guest session',
		'/login?admin',
		{ admin_session: 'ended', session: 'guest-1' },
		undefined
	]
])('%s', async (_, path, cookies: Record<string, string>, location) => {
	const event = {
		cookies: { get: (name: string) => cookies[name] } as unknown as Cookies,
		url: new URL(path, 'http://localhost')
	} as unknown as Parameters<typeof load>[0];

	const result = await Promise.resolve(load(event)).catch((thrown: unknown) => thrown);

	if (location) expect(result).toMatchObject({ status: 302, location });
	else expect(result).toBeUndefined();
});
