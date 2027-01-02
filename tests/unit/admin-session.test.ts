import type { Cookies } from '@sveltejs/kit';
import { afterEach, describe, expect, test, vi } from 'vitest';

const { env, select } = vi.hoisted(() => ({
	env: {} as Record<string, string | undefined>,
	select: vi.fn()
}));

vi.mock('#lib/server/env.js', () => ({ env }));
vi.mock('#lib/server/db.js', () => ({ db: { select } }));
vi.mock('#lib/server/auth.js', () => ({
	getAdminSession: async (id: string) => id === 'admin-1',
	getSession: async (id: string) => (id === 'guest-1' ? { guestPairId: 1 } : null)
}));

type Handler = (event: { cookies: Cookies; url: URL }) => Promise<unknown>;

const url = new URL('http://localhost/');

const modules = import.meta.glob<Record<string, Handler>>(
	[
		'../../src/routes/admin/**/+*.server.ts',
		'../../src/routes/admin/**/+server.ts',
		'../../src/routes/api/admin/**/+server.ts'
	],
	{ eager: true }
);
// Every load and request handler in these folders, including later ones. Form
// actions are objects, so a route that adds some needs its own case here.
const handlers = Object.entries(modules).flatMap(([file, module]) =>
	Object.entries(module)
		.filter(([, value]) => typeof value === 'function')
		.map(([name, handler]) => ({ route: `${file.split('/routes/')[1]} ${name}`, handler }))
);

function jar(values: Record<string, string>): Cookies {
	return { get: (name: string) => values[name] } as unknown as Cookies;
}

function emptyTables(): void {
	const rows = Object.assign(Promise.resolve([]), { orderBy: async () => [] });
	const from = Object.assign(rows, { innerJoin: () => from, leftJoin: () => from });
	select.mockReturnValue({ from: () => from });
}

afterEach(() => {
	delete env.DEV_SKIP_AUTH;
	select.mockReset();
});

test('finds the admin routes', () => {
	expect(handlers.map(({ route }) => route).sort()).toEqual(
		expect.arrayContaining([
			'admin/+layout.server.ts load',
			'admin/+page.server.ts load',
			'admin/preview/+page.server.ts load',
			'api/admin/export/+server.ts GET'
		])
	);
	for (const [file, module] of Object.entries(modules)) {
		expect(Object.keys(module), file).not.toContain('actions');
	}
});

describe.each(handlers)('$route', ({ handler }) => {
	test.each([
		['no cookie', {}],
		['an unknown admin session', { admin_session: 'unknown' }],
		["a guest's session", { session: 'guest-1' }],
		["a guest's session as admin session", { admin_session: 'guest-1' }]
	])('asks for sign-in with %s', async (_, cookies) => {
		emptyTables();

		const result = await handler({ cookies: jar(cookies), url }).catch((thrown: unknown) => thrown);

		if (result instanceof Response) {
			expect(result.status).toBe(401);
		} else {
			expect(result).toMatchObject({ status: 302, location: '/login?admin' });
		}
		expect(select).not.toHaveBeenCalled();
	});

	test('answers with an admin session', async () => {
		emptyTables();

		const result = await handler({ cookies: jar({ admin_session: 'admin-1' }), url });

		if (result instanceof Response) expect(result.status).toBe(200);
		else expect(result).toBeTypeOf('object');
	});

	test('needs no session in development mode', async () => {
		env.DEV_SKIP_AUTH = 'true';

		await expect(handler({ cookies: jar({}), url })).resolves.toBeDefined();
		expect(select).not.toHaveBeenCalled();
	});
});
