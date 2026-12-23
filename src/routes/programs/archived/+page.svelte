<script lang="ts">
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import EmptyCard from '#lib/components/EmptyCard.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { devicePrograms } from '#lib/device-store.js';
	import ProgramRow from '#lib/programs/ProgramRow.svelte';
	import type { Program } from '#lib/programs/programs.js';

	let all = $state<Readable<Program[] | undefined>>();

	onMount(async () => {
		all = (await devicePrograms()).live();
	});

	const archived = $derived(($all ?? []).filter((program) => program.archived));
</script>

<Scaffold title="Archived" back>
	{#each archived as program (program.id)}
		<ProgramRow {program} dim />
	{:else}
		{#if $all}<EmptyCard title="No Archived Programs" />{/if}
	{/each}
</Scaffold>
