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
	import RenameProgram from '#lib/programs/RenameProgram.svelte';
	import { programCount, type Program, type ProgramMenuItem } from '#lib/programs/programs.js';
	import EndCycle from '#lib/training/EndCycle.svelte';
	import StartCycle from '#lib/training/StartCycle.svelte';
	import type { Home, RunningCycle, StartableProgram } from '#lib/training/training.js';

	let all = $state<Readable<Program[] | undefined>>();

	onMount(async () => {
		all = (await devicePrograms()).live();
		const training = await deviceTraining();
		startable = training.startable.live();
		home = training.home.live();
	});

	const programs = $derived($all ?? []);
	const active = $derived(programs.filter((program) => !program.archived));
	const archived = $derived(programs.filter((program) => program.archived));

	let startable = $state<Readable<StartableProgram[] | undefined>>();
	let home = $state<Readable<Home | undefined>>();
	const running = $derived($home?.cycle);

	function cycleItem({ id }: Program): ProgramMenuItem | undefined {
		if (!$home) return undefined;
		if (running?.programId === id)
			return { label: 'End Cycle', run: () => running && endCycle?.askToEnd(running) };
		if (!$startable?.some((program) => program.id === id)) return undefined;
		const start = () => startCycle?.open(id);
		return {
			label: 'Start a Cycle',
			run: () => (running ? endCycle?.askToReplace(running, start) : start())
		};
	}

	let endCycle = $state<{
		askToEnd: (cycle: RunningCycle) => void;
		askToReplace: (cycle: RunningCycle, startAnother: () => void) => void;
	}>();

	let startCycle = $state<{ open: (programId: string) => void }>();
	let renameProgram = $state<{ open: (program: Program) => void }>();
	let newProgram = $state<{ open: (from: DOMRect) => void }>();
</script>

<Scaffold title="Programs" {fab}>
	{#if active.length}
		<p class="lead">{programCount(active.length)}</p>
		{#each active as program (program.id)}
			<ProgramRow
				{program}
				cycleItem={cycleItem(program)}
				onrename={() => renameProgram?.open(program)}
			/>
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
<RenameProgram bind:this={renameProgram} {programs} />
<EndCycle bind:this={endCycle} />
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
