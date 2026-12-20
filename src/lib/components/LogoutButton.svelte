<script lang="ts">
	import { enhance } from '$app/forms';

	let { buttonClass, tabIndex, formClass, hidden }: {
		buttonClass: string;
		tabIndex: number;
		formClass?: string;
		hidden?: boolean;
	} = $props();
</script>

<form method="POST" action="/logout" use:enhance class={formClass} aria-hidden={hidden}>
	<button type="submit" class={buttonClass} aria-label="Gå tilbage til login" tabindex={tabIndex}>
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
	</button>
</form>
