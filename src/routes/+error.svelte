<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import LoginBackdrop from '#lib/components/LoginBackdrop.svelte';

	const buttonClass =
		'inline-block py-3 px-8 bg-soft-gold text-dark-brown rounded-lg font-medium hover:bg-warm-brown hover:text-warm-white transition-colors duration-200 cursor-pointer';
</script>

<LoginBackdrop>
	<div class="max-w-md w-full px-6 text-center">
		<p class="wedding-script-heading text-dark-brown mb-2">
			Ups
		</p>
		<h1 class="font-serif font-light text-dark-brown mb-4 text-2xl sm:text-3xl">
			{page.status}
			{#if page.status === 404}
				— Siden blev ikke fundet
			{:else if page.status === 503}
				— Midlertidig fejl
			{:else if page.status === 500}
				— Serverfejl
			{:else}
				— Noget gik galt
			{/if}
		</h1>
		<div class="w-16 h-px bg-soft-gold mx-auto mt-6 mb-6"></div>
		<p class="text-warm-brown text-lg mb-8">
			{#if page.status === 404}
				Den side, du leder efter, findes ikke.
			{:else if page.status === 503}
				Vi er straks tilbage. Prøv igen om et øjeblik.
			{:else if page.status === 500}
				Der opstod en serverfejl. Prøv igen senere.
			{:else}
				Der opstod en uventet fejl. Prøv igen senere.
			{/if}
		</p>
		{#if page.status === 500}
			<!-- The guest's own page may be what fails, so only this error signs out. -->
			<form method="POST" action="/logout">
				<button type="submit" class={buttonClass}>Gå til login</button>
			</form>
		{:else if page.status === 503}
			<!-- The login page also opens while the database is down. -->
			<a href={resolve('/login')} class={buttonClass} data-sveltekit-reload>Gå til login</a>
		{:else}
			<a href={resolve('/(app)')} class={buttonClass} data-sveltekit-reload>Gå til forsiden</a>
		{/if}
	</div>
</LoginBackdrop>
