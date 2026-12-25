<script lang="ts">
	import { faCheck } from '@fortawesome/free-solid-svg-icons';
	import type { createGuestForm } from '#lib/guest-form.svelte.js';
	import Icon from './Icon.svelte';

	let { form, label }: { form: ReturnType<typeof createGuestForm>; label: string } = $props();
</script>

<button
	type="submit"
	class="px-8 py-3 bg-soft-gold text-dark-brown rounded-lg font-medium hover:bg-warm-brown hover:text-warm-white transition-colors duration-200"
>
	{label}
</button>
{#if form.status === 'saved'}
	<p class="text-warm-brown mt-3 text-sm"><Icon icon={faCheck} class="mr-1" />{form.savedText}</p>
{:else if form.status === 'error'}
	<p class="text-red-600 mt-3 text-sm">Der opstod en fejl — prøv igen</p>
{/if}
