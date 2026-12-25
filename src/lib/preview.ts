import { getContext, setContext } from 'svelte';

const PREVIEW = Symbol('preview');

/**
 * Marks everything below the calling component as a preview: forms have no
 * address to send to and "Gå tilbage" leads to the admin page.
 */
export function setPreview(): void {
	setContext(PREVIEW, true);
}

export function isPreview(): boolean {
	return getContext<boolean | undefined>(PREVIEW) ?? false;
}
