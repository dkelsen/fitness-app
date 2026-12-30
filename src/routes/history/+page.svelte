<script lang="ts">
	import EmptyCard from '#lib/components/EmptyCard.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { dataNow, keepScroll, variantNow } from './prototype/address.svelte.js';
	import { cyclesOf, sessionsOf } from './prototype/fixtures.js';
	import Switcher from './prototype/Switcher.svelte';
	import VariantA from './prototype/VariantA.svelte';
	import VariantB from './prototype/VariantB.svelte';
	import VariantC from './prototype/VariantC.svelte';

	keepScroll();

	const data = $derived(dataNow());
	const sessions = $derived(sessionsOf(data));
</script>

<Scaffold title="History">
	<div class="room">
		{#if !sessions.length}
			<EmptyCard title="No Lifting Sessions yet" />
		{:else if variantNow() === 'A'}
			<VariantA {sessions} />
		{:else if variantNow() === 'B'}
			<VariantB {sessions} cycles={cyclesOf(data)} />
		{:else}
			<VariantC {sessions} {data} />
		{/if}
	</div>
</Scaffold>
{#if import.meta.env.DEV}<Switcher />{/if}

<style>
	.room {
		padding-bottom: 56px;
	}
</style>
