import { expect, test, vi } from 'vitest';
import { POST } from '../../src/routes/api/booking/+server.js';

const { inTransaction } = vi.hoisted(() => ({ inTransaction: vi.fn() }));

vi.mock('#lib/server/db.js', () => ({ inTransaction }));
vi.mock('#lib/server/validate-session.js', () => ({
	validateApiSession: async () => ({ session: { guestPairId: 7 } })
}));

test('saves a booking in a transaction, so a delayed one cannot replace a newer one', async () => {
	const onConflictDoUpdate = vi.fn().mockResolvedValue(undefined);
	const values = vi.fn().mockReturnValue({ onConflictDoUpdate });
	const insert = vi.fn().mockReturnValue({ values });
	inTransaction.mockImplementation(async (run) => run({ insert }));

	const form = new FormData();
	form.set('requested', 'on');
	form.set('notes', 'Near the garden');
	const request = new Request('http://localhost/api/booking', { method: 'POST', body: form });
	const response = await POST({ request, cookies: {} } as Parameters<typeof POST>[0]);

	expect(response.status).toBe(200);
	expect(inTransaction).toHaveBeenCalledTimes(1);
	expect(values).toHaveBeenCalledWith({
		guestPairId: 7,
		requested: true,
		notes: 'Near the garden'
	});
	expect(onConflictDoUpdate).toHaveBeenCalledTimes(1);
});
