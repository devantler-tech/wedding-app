import { test, expect } from '@playwright/test';
import { galleryEntries } from '../../src/lib/gallery-data.js';
import { EAGER_RADIUS } from '../../src/lib/gallery-loading.js';
import { submitInvitationCode } from './invitation-form';

const lcpFontPreloadSelector =
	'link[rel="preload"][as="font"][type="font/woff2"][crossorigin][fetchpriority="high"]';
const heroPreloadSelector =
	'link[rel="preload"][as="image"][type="image/avif"][href="/gl-brydegaard.avif"][fetchpriority="high"]';

async function expectSingleLcpFontPreload(
	page: import('@playwright/test').Page,
	expectedAssetName: string
): Promise<void> {
	const preload = page.locator(lcpFontPreloadSelector);
	await expect(preload).toHaveCount(1);
	const href = await preload.getAttribute('href');
	if (!href) {
		throw new Error('LCP font preload must have an href');
	}
	expect(href).toContain(expectedAssetName);
	const fontResponse = await page.request.get(new URL(href, page.url()).toString());
	expect(fontResponse.ok()).toBe(true);
}

async function expectOptimizedHeroBackground(
	page: import('@playwright/test').Page,
	backgroundSelector: string,
	expectPreload = true
): Promise<void> {
	await expect(page.locator(heroPreloadSelector)).toHaveCount(expectPreload ? 1 : 0);
	for (const { path, contentType, maxBytes } of [
		{ path: '/gl-brydegaard.avif', contentType: 'image/avif', maxBytes: 60_000 },
		{ path: '/gl-brydegaard.webp', contentType: 'image/webp', maxBytes: 70_000 },
		{ path: '/gl-brydegaard.jpg', contentType: 'image/jpeg', maxBytes: undefined }
	]) {
		const response = await page.request.get(path);
		expect(response.ok(), path).toBe(true);
		expect(response.headers()['content-type'], path).toContain(contentType);
		if (maxBytes) {
			expect((await response.body()).byteLength, path).toBeLessThan(maxBytes);
		}
	}
	const picture = page.locator(backgroundSelector).locator('picture.hero-background');
	await expect(picture).toHaveCount(1);
	await expect(picture.locator('source[type="image/avif"][srcset="/gl-brydegaard.avif"]')).toHaveCount(
		1
	);
	await expect(picture.locator('source[type="image/webp"][srcset="/gl-brydegaard.webp"]')).toHaveCount(
		1
	);
	const fallback = picture.locator('img[src="/gl-brydegaard.jpg"][alt=""]');
	await expect(fallback).toHaveCount(1);
	expect(
		await fallback.evaluate((element) => new URL((element as HTMLImageElement).currentSrc).pathname)
	).toBe('/gl-brydegaard.avif');
	const heroRequests = await page.evaluate(() =>
		performance
			.getEntriesByType('resource')
			.map((entry) => new URL(entry.name).pathname)
			.filter((path) => path.startsWith('/gl-brydegaard.'))
	);
	expect(heroRequests).toEqual(['/gl-brydegaard.avif']);
}

test.describe('Login page', () => {
	test('shows login form with correct title', async ({ page }) => {
		await page.goto('/login');
		await expect(page.getByRole('heading', { name: /Aimée.*Nikolai Emil/ })).toBeVisible();
		await expect(page.getByLabel(/invitationskode/i)).toBeVisible();
		await expect(page.getByRole('button', { name: /Se invitation/i })).toBeVisible();
	});

	test('shows date on login page', async ({ page }) => {
		await page.goto('/login');
		await expect(page.getByText('16. maj 2027')).toBeVisible();
	});

	test('shows dev-mode error message for invalid code', async ({ page }) => {
		await page.goto('/login');
		await page.getByLabel(/invitationskode/i).fill('WRONGCODE');
		await page.getByRole('button', { name: /Se invitation/i }).click();
		await expect(page.getByText(/brug koden MOCK1, MOCK2 eller ADMIN/i)).toBeVisible();
	});

	test('preloads the login background image', async ({ page }) => {
		await page.goto('/login');
		await expectOptimizedHeroBackground(page, '.login-bg');
	});

	test('preloads only the login LCP font', async ({ page }) => {
		await page.goto('/login');
		await expectSingleLcpFontPreload(page, 'pinyon-script-latin-400-normal');
	});
});

test.describe('Error page', () => {
	test('shows localized 404 error page for unknown routes', async ({ page }) => {
		await page.goto('/this-page-does-not-exist');
		await expect(page.getByText('Ups')).toBeVisible();
		await expect(page.getByText('404')).toBeVisible();
		await expect(page.getByText(/Siden blev ikke fundet/)).toBeVisible();
		await expect(page.getByText(/Den side, du leder efter, findes ikke/)).toBeVisible();
		await expect(page.getByRole('link', { name: 'Gå til forsiden' })).toBeVisible();
		await expectOptimizedHeroBackground(page, '.login-bg', false);
	});
});

test('a wrong address does not sign the guest out', async ({ page }) => {
	await submitInvitationCode(page, 'MOCK1', '**/');
	await page.goto('/this-page-does-not-exist');
	await page.getByRole('link', { name: 'Gå til forsiden' }).click();
	await expect(page.locator('#rsvp').getByRole('heading', { name: 'RSVP' })).toBeVisible();
});

test.describe('Before the scripts have loaded', () => {
	test('a saved reply leads back to a readable page', async ({ browser, baseURL }) => {
		const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
		const page = await context.newPage();
		await page.goto('/login');
		await page.getByLabel('Indtast jeres invitationskode').fill('MOCK1');
		await page.getByRole('button', { name: 'Se invitation' }).click();

		for (const yes of await page.getByRole('radio', { name: 'Ja, jeg deltager' }).all()) {
			await yes.check();
		}
		await page.getByRole('button', { name: 'Gem svar' }).click();
		await expect(page.locator('#rsvp').getByText('Dit svar er gemt')).toBeVisible();
		await expect(page.getByText('Din booking er gemt')).toHaveCount(0);

		await page.getByRole('button', { name: 'Gem booking' }).click();
		await expect(page.locator('#booking').getByText('Din booking er gemt')).toBeVisible();
		await context.close();
	});

	test('what is entered stays when they arrive', async ({ page }) => {
		let release = () => {};
		const held = new Promise<void>((resolve) => (release = resolve));
		await page.route('**/*.js', async (route) => {
			await held;
			await route.continue();
		});

		await page.goto('/login', { waitUntil: 'commit' });
		const code = page.getByLabel('Indtast jeres invitationskode');
		await code.fill('MOCK1');
		release();
		await page.waitForLoadState('networkidle');
		await expect(code).toHaveValue('MOCK1');
		await page.getByRole('button', { name: 'Se invitation' }).click();
		await expect(page.locator('#rsvp').getByRole('heading', { name: 'RSVP' })).toBeVisible();

		const again = new Promise<void>((resolve) => (release = resolve));
		await page.unroute('**/*.js');
		await page.route('**/*.js', async (route) => {
			await again;
			await route.continue();
		});
		await page.goto('/', { waitUntil: 'commit' });
		const yes = page.getByRole('radio', { name: 'Ja, jeg deltager' }).first();
		const allergies = page.getByLabel('Allergier eller kostbehov').first();
		const room = page.getByRole('checkbox', { name: 'Vi ønsker at booke et værelse' });
		await yes.check();
		await allergies.fill('Nødder');
		await room.check();
		release();
		await page.waitForLoadState('networkidle');
		// The notes only appear once the scripts run.
		await expect(page.getByLabel('Ønsker og bemærkninger')).toBeVisible();
		await expect(yes).toBeChecked();
		await expect(allergies).toHaveValue('Nødder');
		await expect(room).toBeChecked();
	});
});

test.describe('Admin view (dev mode)', () => {
	test('admin code logs in and shows attendee overview', async ({ page }) => {
		await submitInvitationCode(page, 'ADMIN', '**/admin');

		await expect(page.getByRole('heading', { name: /Oversigt over gæster/i })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Anker og Bodil' })).toBeVisible();
		await expect(page.getByText('Anker og Bodil')).toBeVisible();
		await expect(page.getByText(/MOCK13/)).toBeVisible();
	});

	test('"Gå tilbage" does not cover the admin heading', async ({ page }) => {
		for (const viewport of [
			{ width: 375, height: 812 },
			{ width: 800, height: 600 }
		]) {
			await page.setViewportSize(viewport);
			await page.goto('/login');
			await page.getByLabel(/invitationskode/i).fill('ADMIN');
			await page.getByRole('button', { name: /Se invitation/i }).click();
			await page.waitForURL('**/admin');

			const back = await page.getByRole('button', { name: 'Gå tilbage til login' }).boundingBox();
			const heading = await page.getByText('Administrator', { exact: true }).boundingBox();
			if (!back || !heading) {
				throw new Error('the back button and the admin heading must both be rendered');
			}
			// The fixed button sits above the page; the heading must start below it.
			expect(heading.y, `${viewport.width}px`).toBeGreaterThanOrEqual(back.y + back.height);

			await page.getByRole('button', { name: 'Gå tilbage til login' }).click();
			await page.waitForURL('**/login');
		}
	});

	test('full admin code is accepted', async ({ page }) => {
		await page.goto('/login');
		await page.getByLabel(/invitationskode/i).fill('harndrupbryllupadmins1234');
		await page.getByRole('button', { name: /Se invitation/i }).click();
		await page.waitForURL('**/admin');
		await expect(page.getByRole('heading', { name: /Oversigt over gæster/i })).toBeVisible();
	});

	test('"Gå tilbage" on admin view returns to login and clears cookies', async ({
		page,
		context
	}) => {
		await submitInvitationCode(page, 'ADMIN', '**/admin');

		await page.getByRole('button', { name: /Gå tilbage/i }).click();
		await page.waitForURL('**/login');
		await expect(page.getByLabel(/invitationskode/i)).toBeVisible();
		const cookies = await context.cookies();
		expect(cookies.find((c) => c.name === 'admin_session')).toBeUndefined();
	});
});

test.describe('Main page (dev mode)', () => {
	test.beforeEach(async ({ page }) => {
		await submitInvitationCode(page, 'MOCK1', '**/');
	});

	test('shows hero section with greeting and couple names', async ({ page }) => {
		await page.goto('/');
		await expect(page.getByText(/vi skal giftes/i)).toBeVisible();
		await expect(page.getByText(/helt specielle for os/i)).toBeVisible();
		await expect(page.getByRole('heading', { name: /Aimée.*Nikolai Emil/ })).toBeVisible();
	});

	test('shows countdown timer', async ({ page }) => {
		await page.goto('/');
		await expect(page.getByText('Dage', { exact: true })).toBeVisible();
		await expect(page.getByText('Timer', { exact: true })).toBeVisible();
	});

	test('shows program section with events', async ({ page }) => {
		await page.goto('/');
		await expect(page.getByRole('heading', { name: 'Program' })).toBeVisible();
		await expect(page.getByText('Vielse')).toBeVisible();
		await expect(page.getByText('Middag')).toBeVisible();
		await expect(page.getByText('Brudevals')).toBeVisible();
		await expect(page.getByText('Morgenmad (til kl. 10)')).toBeVisible();
		await expect(page.getByText('Tjek ud')).toBeVisible();
	});

	test('keeps gallery captions and alt text in sync when changing photos', async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await page.goto('/');
		await expect(page.getByRole('heading', { name: 'Vores Rejse' })).toBeVisible();

		const gallery = page.locator('.gallery');
		const [first, second] = galleryEntries;
		const firstSlide = gallery.getByRole('button', { name: first.caption, exact: true });
		await expect(firstSlide.locator('img')).toHaveAttribute('alt', first.caption);
		await expect(firstSlide).toContainText(first.caption);

		await gallery.getByRole('button', { name: 'Næste billede', exact: true }).click();
		const secondSlide = gallery.getByRole('button', { name: second.caption, exact: true });
		await expect(secondSlide.locator('img')).toHaveAttribute('alt', second.caption);
		await expect(secondSlide).toContainText(second.caption);
	});

	test('preloads the hero background image', async ({ page }) => {
		await page.goto('/');
		await expectOptimizedHeroBackground(page, '.hero-bg');
	});

	test('preloads only the invitation-page LCP font', async ({ page }) => {
		await page.goto('/');
		await expectSingleLcpFontPreload(page, 'cormorant-garamond-latin-300-normal');
	});

	test('gallery defers off-screen slides instead of eager-loading every photo', async ({
		page
	}) => {
		await page.goto('/');
		const slides = page.locator('.gallery .track img');
		const slideCount = await slides.count();
		const eagerCount = await page.locator('.gallery .track img[loading="eager"]').count();
		const lazyCount = await page.locator('.gallery .track img[loading="lazy"]').count();
		// Exactly the active slide, its peeking neighbours, and one prefetch per
		// side (2 * EAGER_RADIUS + 1) load eagerly; the rest of the gallery must
		// defer so first paint isn't competing with megabytes of below-the-fold
		// photo downloads.
		expect(eagerCount).toBe(2 * EAGER_RADIUS + 1);
		expect(lazyCount).toBe(slideCount - eagerCount);
	});

	test('gallery serves build-time optimized responsive images', async ({ page }) => {
		await page.goto('/');
		const slides = page.locator('.gallery .track img');
		const slideCount = await slides.count();
		expect(slideCount).toBeGreaterThan(0);
		// Every slide is a <picture> offering AVIF and WebP ahead of the JPEG
		// fallback, so no slide ships the original multi-hundred-KB static file.
		const avifCount = await page.locator('.gallery .track picture source[type="image/avif"]').count();
		const webpCount = await page.locator('.gallery .track picture source[type="image/webp"]').count();
		expect(avifCount).toBe(slideCount);
		expect(webpCount).toBe(slideCount);
		expect(await page.locator('.gallery .track img[src^="/gallery/"]').count()).toBe(0);
		// Intrinsic dimensions reserve the slide's box before the photo arrives.
		expect(await page.locator('.gallery .track img[width][height]').count()).toBe(slideCount);
	});

	test('shows RSVP section with guest names', async ({ page }) => {
		await page.goto('/');
		await expect(page.getByRole('heading', { name: 'RSVP' })).toBeVisible();
		await expect(page.getByText('Anker og Bodil')).toBeVisible();
		await expect(page.getByText('Ja, jeg deltager').first()).toBeVisible();
	});

	test('RSVP is not sent while a guest has no answer', async ({ page }) => {
		const rsvpRequests: string[] = [];
		page.on('request', (request) => {
			if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/rsvp') {
				rsvpRequests.push(request.url());
			}
		});
		const rsvp = page.locator('#rsvp');
		const firstGuestYes = rsvp.getByRole('radio', { name: 'Ja, jeg deltager' }).first();
		await firstGuestYes.check();

		await rsvp.getByRole('button', { name: 'Gem svar' }).click();

		// The second guest is still unanswered, so the browser blocks the submit.
		const secondGuestYes = rsvp.getByRole('radio', { name: 'Ja, jeg deltager' }).nth(1);
		expect(await secondGuestYes.evaluate((el: HTMLInputElement) => el.validity.valueMissing)).toBe(
			true
		);
		await expect(rsvp.getByText('Dit svar er gemt')).toHaveCount(0);
		expect(rsvpRequests).toEqual([]);
	});

	test('RSVP saves once every guest has answered', async ({ page }) => {
		const rsvp = page.locator('#rsvp');
		const radios = rsvp.getByRole('radio', { name: 'Ja, jeg deltager' });
		await radios.first().check();
		await rsvp.getByRole('radio', { name: 'Nej, desværre' }).nth(1).check();

		const response = page.waitForResponse(
			(res) => res.request().method() === 'POST' && new URL(res.url()).pathname === '/api/rsvp'
		);
		await rsvp.getByRole('button', { name: 'Gem svar' }).click();

		expect((await response).ok()).toBe(true);
		await expect(rsvp.getByText('Dit svar er gemt')).toBeVisible();
	});

	test('shows room booking section', async ({ page }) => {
		await page.goto('/');
		await expect(page.locator('#booking').getByRole('heading', { name: 'Overnatning' })).toBeVisible();
		await expect(page.getByText(/ønsker at booke et værelse/i)).toBeVisible();
	});

	test('shows practical information', async ({ page }) => {
		await page.goto('/');
		await expect(page.getByRole('heading', { name: 'Praktisk Information' })).toBeVisible();
		await expect(page.getByText(/trøje eller jakke/i)).toBeVisible();
		await expect(page.getByRole('heading', { name: 'En aften for voksne' })).toBeVisible();
	});

	test('introduces the toastmaster', async ({ page }) => {
		await page.goto('/');
		const practical = page.locator('#praktisk');
		await expect(practical.getByRole('heading', { name: 'Toastmaster' })).toBeVisible();
		await expect(practical.getByText('Maja er toastmaster')).toBeVisible();
		await expect(practical.getByText('Facebook (Maja Eksempel)')).toBeVisible();
		await expect(practical.getByRole('link', { name: '12 34 56 78' })).toHaveAttribute(
			'href',
			'tel:+4512345678'
		);
	});

	test('shows wishlist section with link', async ({ page }) => {
		await page.goto('/');
		await expect(page.getByRole('heading', { name: 'Ønskeliste' })).toBeVisible();
		const link = page.getByRole('link', { name: /Ønskeskyen/i });
		await expect(link).toBeVisible();
		await expect(link).toHaveAttribute('href', 'https://onskeskyen.dk/s/eqj9hm');
	});

	test('shows footer', async ({ page }) => {
		await page.goto('/');
		await expect(page.getByText('Gl. Brydegaard').last()).toBeVisible();
	});

	test('"Gå tilbage" deletes session cookie and returns to login', async ({ page, context }) => {
		await context.addCookies([
			{ name: 'session', value: 'dev-session', url: 'http://localhost:4173' }
		]);
		await page.goto('/');
		expect((await context.cookies()).find((c) => c.name === 'session')?.value).toBe('dev-session');

		const back = page.getByRole('button', { name: /Gå tilbage/i }).first();
		await expect(back).toBeVisible();
		await back.click();
		await page.waitForURL('**/login');
		await expect(page.getByLabel(/invitationskode/i)).toBeVisible();
		expect((await context.cookies()).find((c) => c.name === 'session')).toBeUndefined();
	});

	test('"Gå tilbage" deletes admin_session cookie and returns to login', async ({
		page,
		context
	}) => {
		await context.addCookies([
			{
				name: 'admin_session',
				value: 'dev-admin-session',
				url: 'http://localhost:4173'
			}
		]);
		await page.goto('/');
		expect((await context.cookies()).find((c) => c.name === 'admin_session')?.value).toBe(
			'dev-admin-session'
		);

		await page.getByRole('button', { name: /Gå tilbage/i }).first().click();
		await page.waitForURL('**/login');
		expect((await context.cookies()).find((c) => c.name === 'admin_session')).toBeUndefined();
	});

	test('"Gå tilbage" stays accessible inside nav after scrolling past hero', async ({ page }) => {
		await page.goto('/');

		const navBack = page.locator('nav').getByRole('button', { name: /Gå tilbage/i });
		// SvelteKit restores the scroll position while it starts the page, which
		// undoes a scroll made in the first moments after load. Scroll until it
		// holds instead of assuming the page has finished starting.
		await expect(async () => {
			await page.evaluate(() => window.scrollTo(0, window.innerHeight * 2));
			await expect(navBack).toBeVisible({ timeout: 1500 });
		}).toPass();
		await navBack.click();
		await page.waitForURL('**/login');
	});

	test('navigation links work with smooth scroll', async ({ page }) => {
		await page.goto('/');
		// Scroll well past the hero to trigger nav visibility
		await page.evaluate(() => window.scrollTo(0, window.innerHeight * 2));
		await page.waitForTimeout(800);

		const programLink = page.getByRole('link', { name: 'Program' }).first();
		await expect(programLink).toBeVisible();
	});
});

test.describe('Main page – single-guest invitation (dev mode)', () => {
	test.beforeEach(async ({ page }) => {
		await page.goto('/login');
		await page.getByLabel(/invitationskode/i).fill('MOCK2');
		await page.getByRole('button', { name: /Se invitation/i }).click();
		await page.waitForURL('**/');
	});

	test('hero uses singular Danish wording for a single guest', async ({ page }) => {
		await page.goto('/');
		await expect(
			page.getByText('Du er helt speciel for os, så derfor ønsker vi at dele vores store dag med dig.')
		).toBeVisible();
		await expect(page.getByText(/helt specielle for os/i)).toHaveCount(0);
	});
});
