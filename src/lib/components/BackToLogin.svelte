<script lang="ts">
	import LogoutButton from './LogoutButton.svelte';

	let { hideOnScroll = false }: { hideOnScroll?: boolean } = $props();

	let hidden = $state(false);

	$effect(() => {
		if (!hideOnScroll) return;
		const onScroll = () => {
			hidden = window.scrollY > window.innerHeight * 0.8;
		};
		onScroll();
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => window.removeEventListener('scroll', onScroll);
	});
</script>

<LogoutButton
	formClass="fixed top-[calc(1rem+var(--preview-bar,0px))] left-4 z-40 transition-all duration-300 {hidden
		? 'pointer-events-none opacity-0 -translate-y-full'
		: ''}"
	buttonClass="flex items-center gap-2 px-3 py-2 bg-warm-white/90 backdrop-blur-sm border border-sand text-warm-brown text-sm rounded-lg shadow-sm hover:bg-warm-white hover:text-dark-brown hover:border-soft-gold transition-colors"
	tabIndex={hidden ? -1 : 0}
	{hidden}
/>
