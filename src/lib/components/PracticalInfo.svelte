<script lang="ts">
	import {
		faArrowUpRightFromSquare,
		faBanSmoking,
		faHeart,
		faHouse,
		faLocationDot,
		faMicrophone,
		faShirt
	} from '@fortawesome/free-solid-svg-icons';
	import type { ToastmasterContact } from '#lib/server/toastmaster.js';
	import Icon from './Icon.svelte';

	let { toastmaster }: { toastmaster: ToastmasterContact | null } = $props();
</script>

<section id="praktisk" class="py-20 px-6 bg-warm-white">
	<div class="max-w-2xl mx-auto">
		<h2 class="text-4xl sm:text-5xl font-serif font-light text-dark-brown text-center mb-4">Praktisk Information</h2>
		<div class="w-16 h-px bg-soft-gold mx-auto mb-12"></div>

		<div class="space-y-8">
			<div class="flex gap-4 items-start">
				<span class="flex-shrink-0 mt-1 w-7 text-center">
					<Icon icon={faMicrophone} class="text-soft-gold text-xl" />
				</span>
				<div>
					<h3 class="font-serif text-lg text-dark-brown mb-1">Toastmaster</h3>
					<p class="text-warm-brown">
						Maja er toastmaster og guider os gennem aftenen.
						{#if toastmaster}
							Har I et indslag til festen, så giv hende besked på Facebook ({toastmaster.name}) eller på
							telefon <a
								href="tel:{toastmaster.phone}"
								class="text-warm-brown hover:text-dark-brown underline whitespace-nowrap"
								>{toastmaster.phoneLabel}</a
							>.
						{/if}
					</p>
				</div>
			</div>

			<div class="flex gap-4 items-start">
				<span class="flex-shrink-0 mt-1 w-7 text-center">
					<Icon icon={faShirt} class="text-soft-gold text-xl" />
				</span>
				<div>
					<h3 class="font-serif text-lg text-dark-brown mb-1">Påklædning</h3>
					<p class="text-warm-brown">
						Medtag gerne en ekstra trøje eller jakke til udendørs aktiviteter —
						majaftener kan være friske.
					</p>
				</div>
			</div>

			<div class="flex gap-4 items-start">
				<span class="flex-shrink-0 mt-1 w-7 text-center">
					<Icon icon={faHeart} class="text-soft-gold text-xl" />
				</span>
				<div>
					<h3 class="font-serif text-lg text-dark-brown mb-1">En aften for voksne</h3>
					<p class="text-warm-brown">
						Vi elsker jeres børn, men denne dag fejrer vi kun med voksne.
						Vi håber I forstår — og at I kan nyde en aften uden forældrepligter.
					</p>
				</div>
			</div>

			<div class="flex gap-4 items-start">
				<span class="flex-shrink-0 mt-1 w-7 text-center">
					<Icon icon={faHouse} class="text-soft-gold text-xl" />
				</span>
				<div>
					<h3 class="font-serif text-lg text-dark-brown mb-1">Overnatning</h3>
					<p class="text-warm-brown">
						Festen varer til langt ud på natten, og der er morgenmad næste morgen — så
						bliv endelig og sov lige i nærheden. Check ind fra kl. 15.
						Har I ønsker til overnatningen, så skriv dem under
						<a href="#booking" class="text-warm-brown hover:text-dark-brown underline">booking-sektionen</a>,
						så gør vi vores bedste for at få det til at passe.
					</p>
				</div>
			</div>

			<div class="flex gap-4 items-start">
				<span class="flex-shrink-0 mt-1 w-7 text-center">
					<Icon icon={faBanSmoking} class="text-soft-gold text-xl" />
				</span>
				<div>
					<h3 class="font-serif text-lg text-dark-brown mb-1">Røgfrit hotel</h3>
					<p class="text-warm-brown">
						Hotellet er røgfrit indendørs. Der må ryges på udendørsarealer
						under hensyntagen til andre gæster.
					</p>
				</div>
			</div>

			<div class="flex gap-4 items-start">
				<span class="flex-shrink-0 mt-1 w-7 text-center">
					<Icon icon={faLocationDot} class="text-soft-gold text-xl" />
				</span>
				<div>
					<h3 class="font-serif text-lg text-dark-brown mb-1">Adresse</h3>
					<p class="text-warm-brown mb-2">
						Gl. Brydegaard<br />
						Helnæsvej 4, 5683 Brydegård
					</p>
					<a
						href="https://maps.google.com/?q=Gl.+Brydegaard+Helnæsvej+4+5683+Brydegård"
						target="_blank"
						rel="noopener noreferrer"
						class="inline-flex items-center gap-1 text-warm-brown hover:text-dark-brown transition-colors text-sm"
					>
						Åbn i Google Maps <Icon icon={faArrowUpRightFromSquare} class="text-xs ml-1" />
					</a>
				</div>
			</div>
		</div>
	</div>
</section>
