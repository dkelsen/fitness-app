<!--
	PROTOTYPE (issue #12), throwaway: the Programs page. In-memory sample data
	(prototype/data.svelte.ts); a reload resets it. The Programs, then Archived (only when it
	holds something), as on Exercises. The FAB grows into the New Program dialog; Save opens
	the new Program.
-->
<script lang="ts">
	import { flip } from 'svelte/animate';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import EmptyCard from '#lib/components/EmptyCard.svelte';
	import Fab from '#lib/components/Fab.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { closeSheet, isSheetOpen, openSheet } from '#lib/navigation/navigation.js';
	import ProgramDialog from './prototype/ProgramDialog.svelte';
	import ProgramRow from './prototype/ProgramRow.svelte';
	import { newProgram, store, type ProgramDraft } from './prototype/data.svelte.js';

	const active = $derived(store.programs.filter((p) => !p.archived));
	const archived = $derived(store.programs.filter((p) => p.archived));

	const START: ProgramDraft = { name: '', perWeek: 3 };
	let draft = $state<ProgramDraft>({ ...START });
	let fabBox = $state<DOMRect>();

	$effect(() => {
		if (!isSheetOpen('proto-program')) fabBox = undefined;
	});

	function startAdding(fab: HTMLElement) {
		draft = { ...START };
		fabBox = fab.getBoundingClientRect();
		void openSheet('proto-program');
	}

	async function create(saved: ProgramDraft) {
		const prog = newProgram(saved.name, saved.perWeek);
		await closeSheet();
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- prototype
		await goto(`${resolve('/programs')}/${prog.id}`);
	}
</script>

<Scaffold title="Programs" {fab}>
	{#if active.length}
		<div class="label">{active.length} Program{active.length === 1 ? '' : 's'}</div>
		{#each active as prog (prog.id)}
			<div class="item" animate:flip={{ duration: 200 }}>
				<ProgramRow {prog} />
			</div>
		{/each}
	{:else}
		<EmptyCard title="No Programs yet" />
	{/if}
	{#if archived.length}
		<div class="small">
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- prototype -->
			<a href={`${resolve('/programs')}/archived`}>
				Archived<span class="n">{archived.length}</span>
			</a>
		</div>
	{/if}
</Scaffold>

{#snippet fab()}
	<Fab label="New Program" onclick={startAdding} />
{/snippet}

{#if isSheetOpen('proto-program')}
	<ProgramDialog title="New Program" start={START} bind:draft from={fabBox} onsave={create} />
{/if}

<style>
	/* A line only between two rows (DESIGN.md interaction rule 8). */
	.item + .item {
		border-top: 1px solid var(--line);
	}
	.small {
		margin-top: 16px;
	}
	.small a {
		display: flex;
		justify-content: space-between;
		align-items: center;
		min-height: 48px;
		padding: 6px 0;
		font-size: 20px;
		font-weight: 500;
		color: var(--muted);
		text-decoration: none;
	}
	/* As wide as the ⋮ button above, so the count sits in the ⋮ column. */
	.n {
		width: 48px;
		text-align: center;
		font: 400 14px var(--font-num);
		color: var(--muted);
	}
</style>
