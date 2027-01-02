import { json, redirect } from '@sveltejs/kit';
import { env } from '#lib/server/env.js';
import { getAdminSession, getSession } from '#lib/server/auth.js';
import type { Cookies } from '@sveltejs/kit';

type SessionResult =
	| { session: { guestPairId: number }; earlyResponse: null }
	| { session: null; earlyResponse: Response };

export async function validateApiSession(cookies: Cookies): Promise<SessionResult> {
	if (env.DEV_SKIP_AUTH === 'true') {
		return { session: null, earlyResponse: json({ success: true }) };
	}

	const sessionId = cookies.get('session');
	if (!sessionId) {
		return { session: null, earlyResponse: json({ error: 'Unauthorized' }, { status: 401 }) };
	}

	const session = await getSession(sessionId);
	if (!session) {
		return { session: null, earlyResponse: json({ error: 'Unauthorized' }, { status: 401 }) };
	}

	return { session: { guestPairId: session.guestPairId }, earlyResponse: null };
}

export async function hasAdminSession(cookies: Cookies): Promise<boolean> {
	if (env.DEV_SKIP_AUTH === 'true') return true;

	const adminSessionId = cookies.get('admin_session');
	return !!adminSessionId && (await getAdminSession(adminSessionId));
}

/**
 * Sends the visitor to the sign-in unless they have an admin session. Every
 * admin load calls this first. `?admin` keeps the sign-in from sending a guest
 * on to the real guest page, where answers are saved.
 */
export async function requireAdminSession(cookies: Cookies): Promise<void> {
	if (!(await hasAdminSession(cookies))) throw redirect(302, '/login?admin');
}
