import type { RequestHandler } from '@sveltejs/kit';

/**
 * Lets a guest form be sent before the page's scripts have loaded. The browser then
 * opens the address itself and shows the answer, so it is sent back to the form,
 * which says whether the answer was saved. A script asks for no page and gets the
 * answer as it is.
 */
export function guestFormAnswer(section: 'rsvp' | 'booking', handle: RequestHandler): RequestHandler {
	return async (event) => {
		if (!event.request.headers.get('accept')?.includes('text/html')) return handle(event);
		let saved = false;
		try {
			saved = (await handle(event)).ok;
		} catch (err) {
			console.error('Failed to save a guest form:', err);
		}
		return new Response(null, {
			status: 303,
			headers: { location: `/?${saved ? 'gemt' : 'fejl'}=${section}#${section}` }
		});
	};
}
