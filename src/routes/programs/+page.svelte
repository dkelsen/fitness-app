<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import EmptyCard from '#lib/components/EmptyCard.svelte';
	import Fab from '#lib/components/Fab.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { devicePrograms, deviceTraining } from '#lib/device-store.js';
	import NewProgram from '#lib/programs/NewProgram.svelte';
	import ProgramRow from '#lib/programs/ProgramRow.svelte';
	import { programCount, type Program, type ProgramMenuItem } from '#lib/programs/programs.js';
	import StartCycle from '#lib/training/StartCycle.svelte';
	import type { StartableProgram } from '#lib/training/training.js';

	let all = $state<Readable<Program[] | undefined>>();

	onMount(async () => {
		all = (await devicePrograms()).live();
		startable = (await deviceTraining()).startable.live();
	});

	const programs = $derived($all ?? []);
	const active = $derived(programs.filter((program) => !program.archived));
	const archived = $derived(programs.filter((program) => program.archived));

	let startable = $state<Readable<StartableProgram[] | undefined>>();
	const cycleRunning = $derived(programs.some((program) => program.cycleRunning));

	function cycleItem({ id }: Program): ProgramMenuItem | undefined {
		if (cycleRunning || !$startable?.some((program) => program.id === id)) return undefined;
		return { label: 'Start a Cycle', run: () => startCycle?.open(id) };
	}

	let startCycle = $state<{ open: (programId: string) => void }>();
	let newProgram = $state<{ open: (from: DOMRect) => void }>();
</script>

<Scaffold title="Programs" {fab}>
	{#if active.length}
		<p class="lead">{programCount(active.length)}</p>
		{#each active as program (program.id)}
			<ProgramRow {program} cycleItem={cycleItem(program)} />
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
	<Fab
		label="New Program"
		onclick={(fab: HTMLElement) => newProgram?.open(fab.getBoundingClientRect())}
	/>
{/snippet}

<NewProgram bind:this={newProgram} {programs} />
<StartCycle bind:this={startCycle} programs={$startable ?? []} />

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
