<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import EmptyCard from '#lib/components/EmptyCard.svelte';
	import Sheet from '#lib/components/Sheet.svelte';
	import TextButton from '#lib/components/TextButton.svelte';
	import { BACK_ICON } from '#lib/components/icons.js';
	import { closeSheet, openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import StartCycleDialog from './StartCycleDialog.svelte';
	import {
		app,
		cellState,
		cycleProgram,
		dayAt,
		exerciseOf,
		inProgress,
		nextCell,
		openDay,
		rangeText,
		skipDay,
		startable
	} from './state.svelte.js';

	const program = $derived(cycleProgram());
	const running = $derived(inProgress());
	const shownCell = $derived(running ?? nextCell());

	let picked = $state({ week: 1, day: 1 });
	let more = $state(false);
	const pickedState = $derived(app.cycle && cellState(picked.week, picked.day));
	const pickedRunning = $derived(running?.week === picked.week && running.day === picked.day);

	async function start(week: number, day: number) {
		if (openSheetName() === 'lifting:day') await closeSheet();
		if (!openDay(week, day)) {
			await openSheet('lifting:busy');
			return;
		}
		await goto(resolve('/lifting'));
	}

	function show(week: number, day: number) {
		picked = { week, day };
		more = false;
		void openSheet('lifting:day');
	}

	async function skip() {
		skipDay(picked.week, picked.day);
		await closeSheet();
	}

	const WORDS = { done: '✓ Done', skipped: 'Skipped', next: 'Next', upcoming: '' };
</script>

{#if !app.cycle || !program}
	<EmptyCard title="No Cycle running" />
	<button class="primary state-layer" onclick={() => void openSheet('lifting:start-cycle')}>
		Start a Cycle
	</button>
{:else if shownCell}
	{@const day = dayAt(shownCell.week, shownCell.day)}
	<div class="card">
		<p class="label">
			{running ? 'In progress' : 'Next'} · Week {shownCell.week} · Day {shownCell.day}
		</p>
		<h2>{day.name}</h2>
		<p class="sub">{program.name} · {day.rx.length} Exercises</p>
		<button class="primary state-layer" onclick={() => void start(shownCell.week, shownCell.day)}>
			{running ? 'Resume' : 'Start'}
		</button>
	</div>
	<p class="label cycle">Cycle · {app.cycle.weeks} Cycle Weeks</p>
	<div class="grid" style:--columns={program.perWeek}>
		<span></span>
		{#each { length: program.perWeek }, d (d)}<span class="label">Day {d + 1}</span>{/each}
		{#each { length: app.cycle.weeks }, w (w)}
			<span class="label week">W{w + 1}</span>
			{#each { length: program.perWeek }, d (d)}
				{@const state = cellState(w + 1, d + 1)}
				{@const name = dayAt(w + 1, d + 1).name}
				<button
					class="cell state-layer {state}"
					aria-label="Week {w + 1}, Day {d + 1}, {name}, {state}"
					onclick={() => show(w + 1, d + 1)}
				>
					<span class="name">{name}</span>
					<span class="word">{WORDS[state]}</span>
				</button>
			{/each}
		{/each}
	</div>
{/if}

{#if openSheetName() === 'lifting:start-cycle' || (openSheetName() === 'discard' && !app.cycle)}
	<StartCycleDialog />
{/if}

{#if openSheetName() === 'lifting:day' && program}
	{@const day = dayAt(picked.week, picked.day)}
	<Sheet label="{day.name}, Week {picked.week}, Day {picked.day}">
		{#if more}
			<div class="step">
				<TextButton icon={BACK_ICON} onclick={() => (more = false)}>Back</TextButton>
			</div>
			{#if pickedState === 'done' || pickedState === 'skipped'}
				<button class="option state-layer" onclick={() => void start(picked.week, picked.day)}>
					Redo this Day
				</button>
			{:else}
				<button class="option state-layer" onclick={() => void skip()}>Skip this Day</button>
			{/if}
		{:else}
			<p class="label">
				Week {picked.week} · Day {picked.day}{pickedState === 'done'
					? ' · Done'
					: pickedState === 'skipped'
						? ' · Skipped'
						: ''}
			</p>
			<h2>{day.name}</h2>
			{#if startable(picked.week, picked.day)}
				<button class="primary state-layer" onclick={() => void start(picked.week, picked.day)}>
					{pickedRunning ? 'Resume' : 'Start'}
				</button>
			{/if}
			<ul>
				{#each day.rx as rx (rx.id)}
					{@const exercise = exerciseOf(rx.exerciseId)}
					<li>
						<span>{exercise.name}</span>
						<span class="plan">{rx.sets} × {rangeText(rx, exercise.timed)}</span>
					</li>
				{/each}
			</ul>
			{#if !pickedRunning && (startable(picked.week, picked.day) || pickedState === 'done' || pickedState === 'skipped')}
				<TextButton onclick={() => (more = true)}>More options</TextButton>
			{/if}
		{/if}
	</Sheet>
{/if}

{#if openSheetName() === 'lifting:busy' && running}
	<BasicDialog
		headline="{running.name} is in progress"
		text="Finish it before you start another Lifting Session."
	>
		<button class="btn" onclick={() => void closeSheet()}>Cancel</button>
		<button
			class="btn"
			onclick={async () => {
				await closeSheet();
				await start(running.week, running.day);
			}}
		>
			Resume {running.name}
		</button>
	</BasicDialog>
{/if}

<style>
	.card {
		padding: 20px;
		border-radius: var(--radius);
		background: var(--surface);
	}
	h2 {
		margin: 4px 0;
		font-size: 34px;
		font-weight: 700;
		letter-spacing: -0.03em;
		line-height: 1.1;
	}
	.card p {
		margin: 0;
	}
	.sub {
		color: var(--muted);
	}
	.primary {
		width: 100%;
		min-height: 56px;
		margin-top: 16px;
		border-radius: var(--radius);
		background: var(--accent);
		color: var(--accent-ink);
		font-weight: 700;
	}
	.cycle {
		margin: 28px 0 8px;
	}
	.grid {
		display: grid;
		grid-template-columns: 32px repeat(var(--columns), minmax(0, 1fr));
		gap: 8px 6px;
		align-items: center;
		text-align: center;
	}
	.week {
		text-align: left;
	}
	.cell {
		display: flex;
		flex-direction: column;
		justify-content: center;
		min-height: 56px;
		border-radius: 4px;
		border: 1px solid transparent;
		background: var(--surface);
		font-size: 14px;
	}
	.word {
		font: 12px var(--font-num);
		color: var(--muted);
	}
	.done .word {
		color: var(--accent);
	}
	.skipped {
		background: none;
		border: 1px dashed var(--line);
		color: var(--muted);
	}
	.skipped .name {
		text-decoration: line-through;
	}
	.next {
		border-color: var(--accent);
	}
	.next .word {
		color: var(--accent);
	}
	ul {
		margin: 16px 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		padding: 10px 0;
		border-top: 1px solid var(--line);
		overflow-wrap: anywhere;
	}
	.plan {
		flex: none;
		font: 14px var(--font-num);
		color: var(--muted);
	}
	.step {
		margin-left: -12px;
	}
	.option {
		width: 100%;
		min-height: 56px;
		text-align: left;
	}
</style>
