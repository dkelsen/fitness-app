<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import EmptyCard from '#lib/components/EmptyCard.svelte';
	import Fab from '#lib/components/Fab.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { devicePrograms } from '#lib/device-store.js';
	import { closeSheet, isSheetOpen, openSheet } from '#lib/navigation/navigation.js';
	import ProgramDialog from '#lib/programs/ProgramDialog.svelte';
	import ProgramRow from '#lib/programs/ProgramRow.svelte';
	import { programCount, type Program, type ProgramDraft } from '#lib/programs/programs.js';

	let all = $state<Readable<Program[] | undefined>>();

	onMount(async () => {
		all = (await devicePrograms()).live();
	});

	const programs = $derived($all ?? []);
	const active = $derived(programs.filter((program) => !program.archived));
	const archived = $derived(programs.filter((program) => program.archived));

	const START: ProgramDraft = { name: '', perWeek: 3 };
	let draft = $state<ProgramDraft>({ ...START });
	let fabBox = $state<DOMRect>();

	$effect(() => {
		if (!isSheetOpen('program-add')) fabBox = undefined;
	});

	function startAdding(fab: HTMLElement) {
		draft = { ...START };
		fabBox = fab.getBoundingClientRect();
		void openSheet('program-add');
	}

	async function create(saved: ProgramDraft): Promise<string | undefined> {
		const result = await (await devicePrograms()).create(saved);
		if (!result.ok) return result.problem;
		await closeSheet();
		await goto(resolve('/programs/[program]', { program: result.id }));
	}
</script>

<Scaffold title="Programs" {fab}>
	{#if active.length}
		<p class="lead">{programCount(active.length)}</p>
		{#each active as program (program.id)}
			<ProgramRow {program} />
		{/each}
	{:else if $all}
		<EmptyCard title="No Programs yet" />
	{/if}
	{#if archived.length}
		<div class="small">
			<a class="state-layer" href={resolve('/programs/archived')}>
				Archived<span class="n">{archived.length}</span>
			</a>
		</div>
	{/if}
</Scaffold>

{#snippet fab()}
	<Fab label="New Program" onclick={startAdding} />
{/snippet}

{#if isSheetOpen('program-add')}
	<ProgramDialog
		title="New Program"
		start={START}
		bind:draft
		{programs}
		from={fabBox}
		onsave={create}
	/>
{/if}

<style>
	.small {
		margin-top: 16px;
		padding-top: 12px;
		border-top: 1px solid var(--line);
	}
	.small a {
		display: flex;
		justify-content: space-between;
		align-items: center;
		min-height: 48px;
		margin-inline: calc(-1 * var(--page-margin));
		padding: 6px var(--page-margin);
		font-size: 20px;
		font-weight: 500;
		color: var(--ink);
		text-decoration: none;
	}
	.n {
		font: 400 14px var(--font-num);
		color: var(--muted);
	}
</style>
