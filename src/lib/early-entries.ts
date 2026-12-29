import { browser } from '$app/env';

/**
 * What a visitor already entered in a form of the server's page, before the
 * page's scripts loaded. Svelte puts every field back to the saved value when it
 * takes over the page, so call this while a component starts and use the result as
 * the first values. Without such a form, as after a click on a link, it is null.
 */
export function earlyEntries(formId: string): FormData | null {
	if (!browser) return null;
	const form = document.getElementById(formId);
	return form instanceof HTMLFormElement ? new FormData(form) : null;
}

/** The text entered early in a field, or the saved one. */
export function earlyText(entries: FormData | null, name: string, saved: string): string {
	const entered = entries?.get(name);
	return typeof entered === 'string' ? entered : saved;
}
