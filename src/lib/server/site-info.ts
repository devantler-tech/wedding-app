import { env } from '#lib/server/env.js';
import { isRsvpClosed } from '#lib/server/rsvp-deadline.js';
import { toastmasterContact } from '#lib/server/toastmaster.js';

/** What the guest page shows besides the guests' own data. The preview uses it too. */
export function siteInfo() {
	return {
		rsvpClosed: isRsvpClosed(env.RSVP_DEADLINE),
		toastmaster: toastmasterContact(env.TOASTMASTER_NAME, env.TOASTMASTER_PHONE)
	};
}
