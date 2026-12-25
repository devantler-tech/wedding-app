import { json } from '@sveltejs/kit';
import { buildRsvpCsv } from '#lib/server/export.js';
import { hasAdminSession } from '#lib/server/validate-session.js';
import type { RequestHandler } from './$types.js';

/**
 * GET /api/admin/export — download all RSVP rows as CSV.
 * Requires a valid admin session (same gate as the /admin page); the DEV_SKIP_AUTH
 * bypass mirrors the rest of the admin surface for local development.
 */
export const GET: RequestHandler = async ({ cookies }) => {
	if (!(await hasAdminSession(cookies))) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const csv = await buildRsvpCsv();
	return new Response(csv, {
		headers: {
			'Content-Type': 'text/csv; charset=utf-8',
			'Content-Disposition': 'attachment; filename="rsvps.csv"'
		}
	});
};
