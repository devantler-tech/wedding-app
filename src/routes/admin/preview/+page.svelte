<script lang="ts">
	import { resolve } from '$app/paths';
	import GuestPage from '#lib/components/GuestPage.svelte';
	import { setPreview } from '#lib/preview.js';
	import type { PageData } from './$types.js';

	let { data }: { data: PageData } = $props();

	setPreview();

	const choices = $derived([
		{
			label: 'Gæster',
			options: [
				{ text: '1', current: data.guests.length === 1, guests: 1, closed: data.rsvpClosed },
				{ text: '2', current: data.guests.length === 2, guests: 2, closed: data.rsvpClosed }
			]
		},
		{
			label: 'Svar',
			options: [
				{ text: 'åbne', current: !data.rsvpClosed, guests: data.guests.length, closed: false },
				{ text: 'lukkede', current: data.rsvpClosed, guests: data.guests.length, closed: true }
			]
		}
	]);
</script>

<aside
	aria-label="Forhåndsvisning"
	class="preview-bar sticky top-0 z-[60] flex flex-col justify-center gap-1.5 bg-dark-brown px-4 text-xs text-cream sm:flex-row sm:items-center sm:justify-between sm:text-sm"
>
	<div class="flex items-center justify-between gap-3 sm:gap-6">
		<p class="font-medium">Forhåndsvisning: svar gemmes ikke</p>
		<a href={resolve('/admin')} class="underline underline-offset-4">Til oversigten</a>
	</div>
	<div class="flex gap-5">
		{#each choices as { label, options } (label)}
			<div role="group" aria-label={label} class="flex items-center gap-1.5">
				<span>{label}:</span>
				{#each options as option (option.text)}
					<a
						href="{resolve('/admin/preview')}?gaester={option.guests}&svar={option.closed
							? 'lukket'
							: 'aaben'}"
						data-sveltekit-noscroll
						data-sveltekit-replacestate
						aria-current={option.current ? 'true' : undefined}
						class="rounded px-2 py-1 {option.current
							? 'bg-cream text-dark-brown'
							: 'underline underline-offset-4'}">{option.text}</a
					>
				{/each}
			</div>
		{/each}
	</div>
</aside>

<GuestPage {data} />

<style>
	/* The guest page's own fixed elements read this height to stay below the bar. */
	:global(html:has(.preview-bar)) {
		--preview-bar: 5rem;
		scroll-padding-top: var(--preview-bar);
	}
	@media (width >= 40rem) {
		:global(html:has(.preview-bar)) {
			--preview-bar: 3rem;
		}
	}
	.preview-bar {
		height: var(--preview-bar);
	}
</style>
