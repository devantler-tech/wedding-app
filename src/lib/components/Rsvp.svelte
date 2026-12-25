<script lang="ts">
	import { faCalendarCheck, faCheck, faLock } from '@fortawesome/free-solid-svg-icons';
	import Icon from './Icon.svelte';
	import { createSubmitHandler } from '#lib/submit-helper.js';
	import { isPreview } from '#lib/preview.js';

	interface Guest {
		id: number;
		name: string;
		attending: boolean | null;
		dietaryNotes: string | null;
	}

	let { guests, rsvpClosed = false }: { guests: Guest[]; rsvpClosed?: boolean } = $props();

	const preview = isPreview();
	let saved = $state(false);
	let error = $state(false);

	const handleSubmit = createSubmitHandler((s) => {
		saved = s.saved;
		error = s.error;
	}, preview);
</script>

<section id="rsvp" class="py-20 px-6 bg-warm-white">
	<div class="max-w-2xl mx-auto">
		<h2 class="text-4xl sm:text-5xl font-serif font-light text-dark-brown text-center mb-4">RSVP</h2>
		<div class="w-16 h-px bg-soft-gold mx-auto mb-12"></div>

		<p class="text-center text-warm-brown mb-12 text-sm">
			<Icon icon={faCalendarCheck} class="text-soft-gold mr-1" />
			SU senest d. 1. januar 2027
		</p>

		{#if rsvpClosed}
			<p class="text-center text-warm-brown text-base">
				<Icon icon={faLock} class="text-soft-gold mr-1" />
				Tilmeldingsfristen er overskredet, så det er desværre ikke længere muligt at svare
				her. Kontakt os endelig direkte, hvis du har spørgsmål.
			</p>
		{:else}
		<form
			method="POST"
			action={preview ? undefined : '/api/rsvp'}
			onsubmit={handleSubmit}
			class="space-y-8"
		>
			{#each guests as guest, i (guest.id)}
				<div class="bg-cream/50 rounded-xl p-6 border border-sand/30">
					<h3 class="text-xl font-serif text-dark-brown mb-4">{guest.name}</h3>
					<input type="hidden" name={`guestId_${i}`} value={guest.id} />

					<div class="flex gap-4 mb-4">
						<label class="flex items-center gap-2 cursor-pointer">
							<input
								type="radio"
								name={`attending_${i}`}
								value="true"
								checked={guest.attending === true}
								required
								class="w-4 h-4 accent-soft-gold"
							/>
							<span class="text-dark-brown">Ja, jeg deltager</span>
						</label>
						<label class="flex items-center gap-2 cursor-pointer">
							<input
								type="radio"
								name={`attending_${i}`}
								value="false"
								checked={guest.attending === false}
								required
								class="w-4 h-4 accent-soft-gold"
							/>
							<span class="text-dark-brown">Nej, desværre</span>
						</label>
					</div>

					<div>
						<label for={`dietary_${i}`} class="block text-sm text-warm-brown mb-1">
							Allergier eller kostbehov
						</label>
						<input
							id={`dietary_${i}`}
							name={`dietary_${i}`}
							type="text"
							value={guest.dietaryNotes ?? ''}
							placeholder="Fx vegetar, glutenfri..."
							class="w-full px-4 py-2 border border-sand/50 rounded-lg bg-warm-white text-dark-brown placeholder-sand/70 focus:outline-none focus:ring-2 focus:ring-soft-gold focus:border-soft-gold text-sm"
						/>
					</div>
				</div>
			{/each}

			<input type="hidden" name="guestCount" value={guests.length} />

			<div class="text-center">
				<button
					type="submit"
					class="px-8 py-3 bg-soft-gold text-dark-brown rounded-lg font-medium hover:bg-warm-brown hover:text-warm-white transition-colors duration-200"
				>
					Gem svar
				</button>
				{#if saved}
					<p class="text-warm-brown mt-3 text-sm animate-fade-in"><Icon icon={faCheck} class="mr-1" />{preview ? 'Forhåndsvisning: svaret er ikke gemt' : 'Dit svar er gemt'}</p>
				{/if}
				{#if error}
					<p class="text-red-600 mt-3 text-sm">Der opstod en fejl — prøv igen</p>
				{/if}
			</div>
		</form>
		{/if}
	</div>
</section>
