<script lang="ts">
	import GuestPage from '#lib/components/GuestPage.svelte';
	import type { PageData } from './$types.js';

	let { data }: { data: PageData } = $props();
</script>

<GuestPage {data} />
