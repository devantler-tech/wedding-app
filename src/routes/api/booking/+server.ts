import { json } from '@sveltejs/kit';
import { inTransaction } from '#lib/server/db.js';
import { roomBookings } from '#lib/server/schema.js';
import { validateApiSession } from '#lib/server/validate-session.js';
import { guestFormAnswer } from '#lib/server/guest-form-answer.js';

const MAX_NOTES_LENGTH = 500;

export const POST = guestFormAnswer('booking', async ({ request, cookies }) => {
	const { session, earlyResponse } = await validateApiSession(cookies);
	if (earlyResponse) return earlyResponse;

	const formData = await request.formData();
	const requested = formData.get('requested') === 'on';
	const rawNotes = formData.get('notes')?.toString()?.slice(0, MAX_NOTES_LENGTH) ?? null;
	const notes = requested ? rawNotes : null;

	// In a transaction, so that a booking stuck on its way to the database can't
	// arrive later and replace a newer one.
	await inTransaction(async (tx) => {
		await tx
			.insert(roomBookings)
			.values({
				guestPairId: session.guestPairId,
				requested,
				notes
			})
			.onConflictDoUpdate({
				target: roomBookings.guestPairId,
				set: {
					requested,
					notes,
					updatedAt: new Date()
				}
			});
	});

	return json({ success: true });
});
