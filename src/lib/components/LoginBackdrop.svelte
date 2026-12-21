<script lang="ts">
	import type { Snippet } from 'svelte';
	import CornerOrnament from './CornerOrnament.svelte';
	import HeroBackground from './HeroBackground.svelte';

	let { children, preload = false }: { children: Snippet; preload?: boolean } = $props();
</script>

<div class="login-bg min-h-screen flex items-center justify-center bg-cream relative overflow-hidden">
	<HeroBackground {preload} />
	<CornerOrnament corner="tl" size={150} />
	<CornerOrnament corner="tr" size={150} />
	{@render children()}
</div>

<style>
	.login-bg {
		position: relative;
		isolation: isolate;
	}
	.login-bg::after {
		content: '';
		position: absolute;
		inset: 0;
		background: radial-gradient(
			ellipse at center,
			rgba(240, 223, 204, 0.55) 0%,
			rgba(240, 223, 204, 0.85) 70%,
			rgba(240, 223, 204, 0.95) 100%
		);
		z-index: -1;
	}
</style>
