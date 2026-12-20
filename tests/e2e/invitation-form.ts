import type { Page } from '@playwright/test';

export async function submitInvitationCode(page: Page, code: string, destination: string) {
	await page.goto('/login');
	await page.getByLabel(/invitationskode/i).fill(code);
	await page.getByRole('button', { name: /Se invitation/i }).click();
	await page.waitForURL(destination);
}
