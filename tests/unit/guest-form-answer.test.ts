import { json } from '@sveltejs/kit';
import type { RequestEvent } from '@sveltejs/kit';
import { expect, test, vi } from 'vitest';
import { guestFormAnswer } from '../../src/lib/server/guest-form-answer.js';

const BROWSER = 'text/html,application/xhtml+xml,*/*;q=0.8';

function send(accept: string, handle: () => Response | Promise<Response>) {
	const request = new Request('http://localhost/api/rsvp', { method: 'POST', headers: { accept } });
	return guestFormAnswer('rsvp', handle)({ request } as RequestEvent);
}

test('a browser that opens the address is sent back to the form', async () => {
	const response = await send(BROWSER, () => json({ success: true }));
	expect(response.status).toBe(303);
	expect(response.headers.get('location')).toBe('/?gemt=rsvp#rsvp');
});

test('an answer that was not saved is never shown as saved', async () => {
	vi.spyOn(console, 'error').mockImplementation(() => {});
	for (const handle of [
		() => json({ error: 'RSVP is closed' }, { status: 403 }),
		() => {
			throw new Error('database unavailable');
		}
	]) {
		const response = await send(BROWSER, handle);
		expect(response.headers.get('location')).toBe('/?fejl=rsvp#rsvp');
	}
});

test('a script gets the answer as it is', async () => {
	const answer = json({ success: true });
	expect(await send('*/*', () => answer)).toBe(answer);
	await expect(
		send('*/*', () => {
			throw new Error('database unavailable');
		})
	).rejects.toThrow('database unavailable');
});
