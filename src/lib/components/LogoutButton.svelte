<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { isPreview } from '#lib/preview.js';

	let { buttonClass, tabIndex, formClass, hidden }: {
		buttonClass: string;
		tabIndex: number;
		formClass?: string;
		hidden?: boolean;
	} = $props();

	const preview = isPreview();
</script>

{#snippet content()}
	<svg
		xmlns="http://www.w3.org/2000/svg"
		class="h-4 w-4"
		fill="none"
		viewBox="0 0 24 24"
		stroke="currentColor"
		aria-hidden="true"
	>
		<path
			stroke-linecap="round"
			stroke-linejoin="round"
			stroke-width="1.5"
			d="M15 19l-7-7 7-7"
		/>
	</svg>
	<span>Gå tilbage</span>
{/snippet}

{#if preview}
	<a
		href={resolve('/admin')}
		class="{formClass} {buttonClass}"
		aria-label="Gå tilbage til oversigten"
		aria-hidden={hidden}
		tabindex={tabIndex}
	>
		{@render content()}
	</a>
{:else}
	<form method="POST" action="/logout" use:enhance class={formClass} aria-hidden={hidden}>
		<button type="submit" class={buttonClass} aria-label="Gå tilbage til login" tabindex={tabIndex}>
			{@render content()}
		</button>
	</form>
{/if}
