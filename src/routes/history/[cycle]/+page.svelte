<script lang="ts">
	import { page } from '$app/state';
	import { dataNow } from '../prototype/address.svelte.js';
	import CyclePage from '../prototype/CyclePage.svelte';
	import LiftPage from '../prototype/LiftPage.svelte';
	import { liftById } from '../prototype/lifts.js';

	const lift = $derived(liftById(dataNow(), page.params.cycle));
</script>

{#if lift}
	<LiftPage {lift} />
{:else}
	<CyclePage />
{/if}
