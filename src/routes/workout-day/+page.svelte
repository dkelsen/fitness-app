<script lang="ts">
	import SupersetLabel from '../lifting/prototype/SupersetLabel.svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import OverflowMenu, { type MenuItem } from '#lib/components/OverflowMenu.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { back } from '#lib/navigation/browser-history.js';
	import { openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import BusyDialog from '../lifting/prototype/BusyDialog.svelte';
	import Sheet from '#lib/components/Sheet.svelte';
	import PlanLine from '../lifting/prototype/PlanLine.svelte';
	import { screenMoved } from '../lifting/prototype/tap.js';
	import {
		app,
		cellState,
		cycleProgram,
		exerciseOf,
		inProgress,
		openDay,
		shownDay,
		skipDay,
		startable,
		supersetLabels
	} from '../lifting/prototype/state.svelte.js';

	const cell = app.cycle ? app.viewing : undefined;
	const day = $derived(cell && cycleProgram() && shownDay(cell.week, cell.day));
	const running = $derived(inProgress());
	const resumes = $derived(!!cell && running?.week === cell.week && running.day === cell.day);
	const status = $derived(cell && !resumes ? cellState(cell.week, cell.day) : undefined);
	const past = $derived(status === 'done' || status === 'skipped');
	const labels = $derived(supersetLabels(day?.rx ?? []));
	const supersets = $derived.by(() => {
		const list = day?.rx ?? [];
		const result: { rx: (typeof list)[number]; at: number }[][] = [];
		list.forEach((rx, at) => {
			if (list[at - 1]?.supersetWithNext) result.at(-1)!.push({ rx, at });
			else result.push([{ rx, at }]);
		});
		return result;
	});

	let reading = $state<{ name: string; note: string }>();

	function read(name: string, note: string) {
		screenMoved();
		reading = { name, note };
		void openSheet('lifting:notes');
	}

	onMount(() => {
		if (!cell) void goto(resolve('/'), { replace: true });
		document.getElementById('page-scroll')!.scrollTop = 0;
	});

	const log = () => goto(resolve('/lifting'), { replace: true });

	async function start() {
		screenMoved();
		if (openDay(cell!.week, cell!.day)) await log();
		else await openSheet('lifting:busy');
	}

	async function skip() {
		screenMoved();
		const { week, day: number } = cell!;
		await back();
		skipDay(week, number);
	}

	const menu = $derived.by((): MenuItem[] => {
		if (!cell || resumes) return [];
		if (past) return [{ label: 'Redo this Workout Day', run: start }];
		if (startable(cell.week, cell.day)) return [{ label: 'Skip this Workout Day', run: skip }];
		return [];
	});
</script>

{#snippet actions()}
	<OverflowMenu name="row-menu:workout-day" items={menu} />
{/snippet}

<Scaffold
	title={day?.name ?? ''}
	subtitleLead={cell && `Cycle Week ${cell.week}`}
	subtitle={cell &&
		`Workout Day ${cell.day}${status === 'done' ? ' · Done' : status === 'skipped' ? ' · Skipped' : ''}`}
	back
	actions={menu.length ? actions : undefined}
>
	{#if day && cell}
		<ul>
			{#each supersets as group (group[0].rx.id)}
				<li class:superset={group.length > 1}>
					{#if group.length > 1}<SupersetLabel padding="14px 16px 0" />{/if}
					{#each group as { rx, at } (rx.id)}
						{@const exercise = exerciseOf(rx.exerciseId)}
						<div class="entry">
							<span class="name">
								<span class="letter">{labels[at]}</span>
								{exercise.name}
							</span>
							<PlanLine {rx} timed={exercise.timed} />
							{#if rx.note}
								<button
									class="read state-layer"
									aria-label="Program note for {exercise.name}: {rx.note}"
									onclick={() => read(exercise.name, rx.note)}
								></button>
							{/if}
						</div>
					{/each}
				</li>
			{/each}
		</ul>
		{#if resumes || (!past && startable(cell.week, cell.day))}
			<div class="bottom">
				<button class="start filled state-layer" onclick={() => void start()}>
					{resumes ? 'Resume' : 'Start'}
				</button>
			</div>
		{/if}
	{/if}
</Scaffold>

{#if reading && openSheetName() === 'lifting:notes'}
	<Sheet name="lifting:notes" label="Program note, {reading.name}">
		<h2>{reading.name}</h2>
		<p class="label">Program note</p>
		<p class="full">{reading.note}</p>
	</Sheet>
{/if}

{#if openSheetName() === 'lifting:busy' && running}
	<BusyDialog name={running.name} day={day?.name} resume={log} />
{/if}

<style>
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		margin-bottom: 12px;
		border-radius: var(--radius);
		background: var(--surface);
	}
	.entry {
		position: relative;
		padding: 14px 16px;
	}
	.superset .entry:first-of-type {
		padding-top: 0;
	}
	.entry + .entry {
		padding-top: 6px;
	}
	.read {
		position: absolute;
		inset: 0;
		width: 100%;
		border-radius: var(--radius);
	}
	.name {
		display: block;
		font-size: 17px;
		font-weight: 700;
		line-height: 28px;
		overflow-wrap: anywhere;
	}
	.letter {
		margin-right: 4px;
		color: var(--letter-colour);
		font: 600 15px var(--font-num);
	}
	h2 {
		margin: 0 0 12px;
		font-size: 20px;
		line-height: 1.25;
		overflow-wrap: anywhere;
	}
	.full {
		margin: 8px 0 0;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	ul:has(+ .bottom) {
		padding-bottom: 88px;
	}
	.bottom {
		position: fixed;
		left: 0;
		right: 0;
		bottom: calc(var(--safe-bottom) + var(--snackbar-room));
		padding: 12px var(--page-margin) 16px;
		background: var(--bg);
	}
	.start {
		width: 100%;
		min-height: 64px;
		border-radius: var(--radius);
		background: var(--accent);
		color: var(--accent-ink);
		font-weight: 700;
		font-size: 18px;
	}
</style>
