import { requireAdminSession } from '#lib/server/validate-session.js';
import type { LayoutServerLoad } from './$types.js';

export const load: LayoutServerLoad = async ({ cookies }) => {
	await requireAdminSession(cookies);

	return {};
};
