import { fail, redirect } from '@sveltejs/kit';
import { env } from '#lib/server/env.js';
import {
	validateCode,
	createSession,
	validateAdminCode,
	createAdminSession,
	getAdminSession,
	getSession
} from '#lib/server/auth.js';
import {
	setSessionCookie,
	setAdminSessionCookie,
	setDevSessionCookie,
	setDevAdminSessionCookie,
	DEV_SESSION_SINGLE
} from '#lib/server/cookies.js';
import type { Actions, PageServerLoad } from './$types.js';

// Verifying an existing session is only an optimization (skip the login form
// when already authenticated). If the database is unreachable we cannot verify,
// so we fall through and render the login form instead of 500-ing — this keeps
// the "Gå til login" escape on the error page working during a DB outage.
async function hasValidAdminSession(sessionId: string): Promise<boolean> {
	if (env.DEV_SKIP_AUTH === 'true') return true;
	try {
		return await getAdminSession(sessionId);
	} catch (err) {
		console.error('Login: admin session check failed (database unavailable?):', err);
		return false;
	}
}

async function hasValidGuestSession(sessionId: string): Promise<boolean> {
	if (env.DEV_SKIP_AUTH === 'true') return true;
	try {
		return (await getSession(sessionId)) !== null;
	} catch (err) {
		console.error('Login: guest session check failed (database unavailable?):', err);
		return false;
	}
}

export const load: PageServerLoad = async ({ cookies, url }) => {
	const adminSessionId = cookies.get('admin_session');
	if (adminSessionId && (await hasValidAdminSession(adminSessionId))) {
		throw redirect(302, '/admin');
	}

	// Someone whose admin session ended wants to sign in again, not to be a guest.
	if (url.searchParams.has('admin')) return;

	const sessionId = cookies.get('session');
	if (sessionId && (await hasValidGuestSession(sessionId))) {
		throw redirect(302, '/');
	}
};

export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const data = await request.formData();
		const code = data.get('code')?.toString().trim().toUpperCase() ?? '';

		if (!code) {
			return fail(400, { error: 'Indtast venligst en kode', code });
		}

		if (env.DEV_SKIP_AUTH === 'true') {
			const upper = code.toUpperCase().trim();
			if (upper === 'ADMIN' || validateAdminCode(code)) {
				setDevAdminSessionCookie(cookies);
				throw redirect(303, '/admin');
			}
			if (upper === 'MOCK1') {
				setDevSessionCookie(cookies);
				throw redirect(303, '/');
			}
			if (upper === 'MOCK2') {
				setDevSessionCookie(cookies, DEV_SESSION_SINGLE);
				throw redirect(303, '/');
			}
			return fail(400, { error: 'Dev mode: brug koden MOCK1, MOCK2 eller ADMIN', code });
		}

		if (validateAdminCode(code)) {
			const adminSessionId = await createAdminSession();
			setAdminSessionCookie(cookies, adminSessionId);
			throw redirect(303, '/admin');
		}

		let pair;
		try {
			pair = await validateCode(code);
		} catch (err) {
			console.error('Failed to validate guest code:', err);
			return fail(500, {
				error: 'Der opstod en serverfejl. Prøv igen senere.',
				code
			});
		}
		if (!pair) {
			return fail(400, { error: 'Ugyldig kode. Prøv igen.', code });
		}

		let sessionId;
		try {
			sessionId = await createSession(pair.id);
		} catch (err) {
			console.error('Failed to create session:', err);
			return fail(500, {
				error: 'Der opstod en serverfejl. Prøv igen senere.',
				code
			});
		}

		setSessionCookie(cookies, sessionId);
		throw redirect(303, '/');
	}
};
