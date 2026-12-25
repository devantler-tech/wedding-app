import { isPreview } from './preview.js';

const SAVED_TIMEOUT_MS = 3000;
const ERROR_TIMEOUT_MS = 5000;

/**
 * A form on the guest page. In a preview it has no address, so nothing is sent,
 * also when the browser submits it before the page's scripts have loaded.
 */
export function createGuestForm(address: string, savedText: string) {
	const preview = isPreview();
	let status = $state<'saved' | 'error' | null>(null);

	function show(next: 'saved' | 'error', timeout: number): void {
		status = next;
		setTimeout(() => (status = null), timeout);
	}

	return {
		action: preview ? undefined : address,
		savedText: preview ? 'Forhåndsvisning: intet er gemt' : savedText,
		get status() {
			return status;
		},
		async submit(event: SubmitEvent): Promise<void> {
			event.preventDefault();
			const body = new FormData(event.currentTarget as HTMLFormElement);
			try {
				const ok = preview || (await fetch(address, { method: 'POST', body })).ok;
				if (ok) show('saved', SAVED_TIMEOUT_MS);
				else show('error', ERROR_TIMEOUT_MS);
			} catch {
				show('error', ERROR_TIMEOUT_MS);
			}
		}
	};
}
