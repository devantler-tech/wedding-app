import { PgDialect } from 'drizzle-orm/pg-core';
import { expect, test, vi } from 'vitest';
import { POST } from '../../src/routes/api/rsvp/+server.js';

const { transaction } = vi.hoisted(() => ({ transaction: vi.fn() }));

vi.mock('#lib/server/db.js', () => ({ inTransaction: transaction }));
vi.mock('#lib/server/env.js', () => ({ env: {} }));
vi.mock('#lib/server/validate-session.js', () => ({
	validateApiSession: async () => ({ session: { guestPairId: 7 } })
}));

test('saves an RSVP with one update scoped to the current invitation', async () => {
	const where = vi.fn().mockResolvedValue(undefined);
	const set = vi.fn().mockReturnValue({ where });
	const update = vi.fn().mockReturnValue({ set });
	transaction.mockImplementation(async (run) => run({ update }));

	const form = new FormData();
	form.set('guestCount', '1');
	form.set('guestId_0', '42');
	form.set('attending_0', 'true');
	form.set('dietary_0', 'Vegetarian');
	const request = new Request('http://localhost/api/rsvp', { method: 'POST', body: form });
	const response = await POST({ request, cookies: {} } as Parameters<typeof POST>[0]);

	expect(response.status).toBe(200);
	expect(update).toHaveBeenCalledTimes(1);
	expect(set).toHaveBeenCalledWith({
		attending: true,
		dietaryNotes: 'Vegetarian',
		updatedAt: expect.any(Date)
	});
	expect(where).toHaveBeenCalledTimes(1);
	expect(new PgDialect().sqlToQuery(where.mock.calls[0][0])).toMatchObject({
		sql: '("guests"."id" = $1 and "guests"."guest_pair_id" = $2)',
		params: [42, 7]
	});
});
