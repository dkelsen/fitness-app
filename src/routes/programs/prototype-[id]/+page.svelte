<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { closeSheet, goToPage, openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import BusyDialog from '../../lifting/prototype/BusyDialog.svelte';
	import StartCycleDialog from '../../lifting/prototype/StartCycleDialog.svelte';
	import {
		app,
		cycleProgram,
		exerciseOf,
		inProgress,
		programOf,
		rangeText
	} from '../../lifting/prototype/state.svelte.js';

	const program = $derived(programOf(page.params.id ?? ''));
	let starting = $state(false);
	let before: typeof app.cycle;
	const running = $derived(inProgress());

	function start() {
		if (running) void openSheet('lifting:busy');
		else if (app.cycle) void openSheet('lifting:end-cycle');
		else void open();
	}

	async function open() {
		before = app.cycle;
		starting = true;
		await openSheet('lifting:start-cycle');
	}

	async function end() {
		await closeSheet();
		await open();
	}

	async function resume() {
		await goToPage('home');
		await goto(resolve('/lifting'));
	}

	$effect(() => {
		if (!starting || openSheetName() || app.cycle === before) return;
		starting = false;
		void goToPage('home');
	});
</script>

<Scaffold title={program?.name ?? 'Nothing here'} subtitle="Program" back>
	{#if program}
		<p class="lead">{program.perWeek} Workout Days per Cycle Week</p>
		<button class="primary state-layer" onclick={start}>Start a Cycle</button>
		{#each program.days as day (day.id)}
			<h2 class="label sec">{day.name}</h2>
			<ul>
				{#each day.rx as rx (rx.id)}
					{@const exercise = exerciseOf(rx.exerciseId)}
					<li>{exercise.name}<span>{rx.sets} × {rangeText(rx, exercise.timed)}</span></li>
				{/each}
			</ul>
		{/each}
	{/if}
</Scaffold>

{#if openSheetName() === 'lifting:start-cycle' || (openSheetName() === 'discard' && starting)}
	<StartCycleDialog picked={program?.id} />
{/if}

{#if openSheetName() === 'lifting:busy' && running}
	<BusyDialog name={running.name} {resume} />
{/if}

{#if openSheetName() === 'lifting:end-cycle'}
	<BasicDialog
		headline="End the {cycleProgram()?.name} Cycle?"
		text="Only one Cycle runs at a time. It ends when the new one starts, and its Workout Days not done keep no status."
	>
		<button class="btn" onclick={() => void closeSheet()}>Cancel</button>
		<button class="btn danger" onclick={() => void end()}>End Cycle</button>
	</BasicDialog>
{/if}

<style>
	.primary {
		width: 100%;
		min-height: 56px;
		border-radius: var(--radius);
		background: var(--accent);
		color: var(--accent-ink);
		font-weight: 700;
	}
	ul {
		margin: 8px 0 0;
		padding: 0;
		list-style: none;
	}
	li {
		padding: 10px 0;
		border-top: 1px solid var(--line);
		overflow-wrap: anywhere;
	}
	span {
		display: block;
		font: 14px var(--font-num);
		color: var(--muted);
	}
</style>
