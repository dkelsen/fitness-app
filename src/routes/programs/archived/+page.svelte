<!--
	PROTOTYPE (issue #12), throwaway: the Archived Programs, with dimmed names. Restore one with
	a swipe or its ⋮ menu. No FAB: this page adds none.
-->
<script lang="ts">
	import { flip } from 'svelte/animate';
	import EmptyCard from '#lib/components/EmptyCard.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import ProgramRow from '../prototype/ProgramRow.svelte';
	import { store } from '../prototype/data.svelte.js';

	const archived = $derived(store.programs.filter((p) => p.archived));
</script>

<Scaffold title="Archived" back>
	{#each archived as prog (prog.id)}
		<div class="item" animate:flip={{ duration: 200 }}>
			<ProgramRow {prog} dim />
		</div>
	{:else}
		<EmptyCard title="No Archived Programs" />
	{/each}
</Scaffold>

<style>
	.item + .item {
		border-top: 1px solid var(--line);
	}
</style>
