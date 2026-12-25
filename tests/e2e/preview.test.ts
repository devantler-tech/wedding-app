import { expect, test } from '@playwright/test';
import { submitInvitationCode } from './invitation-form';

test.beforeEach(async ({ page, context }) => {
	await submitInvitationCode(page, 'ADMIN', '**/admin');
	// A guest session in the same browser, as when the admin has tried a code.
	await context.addCookies([
		{ name: 'session', value: 'dev-session', url: new URL(page.url()).origin }
	]);
	await page.getByRole('link', { name: 'Se siden som gæst' }).click();
	await page.waitForURL('**/admin/preview');
});

test('shows the guest page with made-up guests', async ({ page }) => {
	await expect(page.getByText('Forhåndsvisning: svar gemmes ikke')).toBeVisible();
	await expect(page.getByText('Kære Gæst Eksempel og Ledsager Eksempel')).toBeVisible();
	await expect(page.locator('#praktisk').getByText('Facebook (Maja Eksempel)')).toBeVisible();

	const sections = () => page.locator('main > section').evaluateAll((all) => all.map((s) => s.id));
	const previewed = await sections();
	await page.goto('/');
	expect(previewed).toEqual(await sections());
	expect(previewed).toContain('rsvp');
});

test('the forms send nothing', async ({ page }) => {
	const sent: string[] = [];
	page.on('request', (request) => {
		if (request.method() !== 'GET') sent.push(`${request.method()} ${request.url()}`);
	});

	const rsvp = page.locator('#rsvp');
	await rsvp.getByRole('radio', { name: 'Ja, jeg deltager' }).first().check();
	await rsvp.getByRole('radio', { name: 'Nej, desværre' }).nth(1).check();
	await rsvp.getByRole('button', { name: 'Gem svar' }).click();
	await expect(rsvp.getByText('Forhåndsvisning: intet er gemt')).toBeVisible();

	const booking = page.locator('#booking');
	await booking.getByRole('checkbox').check();
	await booking.getByRole('button', { name: 'Gem booking' }).click();
	await expect(booking.getByText('Forhåndsvisning: intet er gemt')).toBeVisible();

	expect(sent).toEqual([]);
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });

	test('the forms have no address, and the preview refuses what they send', async ({ page }) => {
		const forms = page.locator('form');
		await expect(forms).toHaveCount(2);
		for (const form of await forms.all()) await expect(form).not.toHaveAttribute('action');
		await expect(page.locator('[formaction]')).toHaveCount(0);

		const answer = page.waitForResponse((response) => response.request().method() === 'POST');
		await page.getByRole('button', { name: 'Gem booking' }).click({ noWaitAfter: true });
		expect(new URL((await answer).url()).pathname).toBe('/admin/preview');
		expect((await answer).status()).toBe(405);
	});
});

test('switches between one and two guests, and open and closed answers', async ({ page }) => {
	const bar = page.getByRole('complementary', { name: 'Forhåndsvisning' });
	await bar.getByRole('link', { name: '1', exact: true }).click();
	await expect(page.getByText('Du er helt speciel for os')).toBeVisible();

	await bar.getByRole('link', { name: 'lukkede' }).click();
	await expect(page.getByText('Tilmeldingsfristen er overskredet')).toBeVisible();
	await expect(page.getByText('Du er helt speciel for os')).toBeVisible();
	await expect(bar.getByRole('link', { name: 'lukkede' })).toHaveAttribute('aria-current', 'true');
});

test('"Gå tilbage" leads to the admin page and keeps both sessions', async ({ page, context }) => {
	await page.getByRole('link', { name: 'Gå tilbage til oversigten' }).first().click();
	await page.waitForURL('**/admin');

	const names = (await context.cookies()).map(({ name }) => name);
	expect(names).toEqual(expect.arrayContaining(['admin_session', 'session']));
});

for (const [device, viewport] of [
	['small phone', { width: 320, height: 640 }],
	['phone', { width: 390, height: 844 }],
	['desktop', { width: 1280, height: 800 }]
] as const) {
	test(`the bar stays above the menu on a ${device}`, async ({ page }) => {
		await page.setViewportSize(viewport);
		await page.locator('#booking').scrollIntoViewIfNeeded();

		const bar = page.getByRole('complementary', { name: 'Forhåndsvisning' });
		const menu = page.getByRole('navigation');
		await expect(menu).toHaveCSS('opacity', '1');
		await expect(async () => {
			const barBox = await bar.boundingBox();
			const menuBox = await menu.boundingBox();
			expect(barBox?.y).toBe(0);
			expect(menuBox?.y).toBe(barBox?.height);
		}).toPass();
		const fits = await page.evaluate(() => ({
			page: document.documentElement.scrollWidth <= window.innerWidth,
			bar: [...document.querySelectorAll('.preview-bar *')].every((element) => {
				const box = element.getBoundingClientRect();
				const height = document.querySelector('.preview-bar')?.clientHeight ?? 0;
				return box.left >= 0 && box.right <= window.innerWidth && box.top >= 0 && box.bottom <= height;
			})
		}));
		expect(fits).toEqual({ page: true, bar: true });
	});
}
