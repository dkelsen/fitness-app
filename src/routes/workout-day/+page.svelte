<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
	import OverflowMenu, { type MenuItem } from '#lib/components/OverflowMenu.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { back } from '#lib/navigation/browser-history.js';
	import { openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import BusyDialog from '../lifting/prototype/BusyDialog.svelte';
	import { DAY_ICON } from '../lifting/prototype/notes.svelte.js';
	import { screenMoved } from '../lifting/prototype/tap.js';
	import {
		app,
		cellState,
		cycleProgram,
		dayAt,
		exerciseOf,
		inProgress,
		openDay,
		rangeText,
		skipDay,
		startable,
		supersetLabels
	} from '../lifting/prototype/state.svelte.js';

	const cell = app.cycle ? app.viewing : undefined;
	const day = $derived(cell && cycleProgram() && dayAt(cell.week, cell.day));
	const state = $derived(cell && cellState(cell.week, cell.day));
	const running = $derived(inProgress());
	const resumes = $derived(!!cell && running?.week === cell.week && running.day === cell.day);
	const past = $derived(state === 'done' || state === 'skipped');
	const labels = $derived(supersetLabels(day?.rx ?? []));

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
	subtitle={cell &&
		`Cycle Week ${cell.week} · Workout Day ${cell.day}${state === 'done' ? ' · Done' : state === 'skipped' ? ' · Skipped' : ''}`}
	back
	actions={menu.length ? actions : undefined}
>
	{#if day && cell}
		<ul>
			{#each day.rx as rx, at (rx.id)}
				{@const exercise = exerciseOf(rx.exerciseId)}
				<li class:joined={rx.supersetWithNext}>
					<span class="name">
						{#if labels[at]}<span class="letter">{labels[at]}</span>{/if}
						{exercise.name}
					</span>
					<span class="plan">
						{rx.sets} × {rangeText(rx, exercise.timed)}
					</span>
					{#if rx.note}
						<span class="note">
							<span role="img" aria-label="On {day.name}"><Icon icon={DAY_ICON} size={16} /></span>
							{rx.note}
						</span>
					{/if}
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

{#if openSheetName() === 'lifting:busy' && running}
	<BusyDialog name={running.name} resume={log} />
{/if}

<style>
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 6px;
		min-height: 80px;
		margin-bottom: 12px;
		padding: 16px;
		border-radius: var(--radius);
		background: var(--surface);
	}
	li.joined {
		margin-bottom: 2px;
	}
	.name {
		font-size: 17px;
		font-weight: 700;
		line-height: 1.3;
		overflow-wrap: anywhere;
	}
	.letter {
		margin-right: 4px;
		color: var(--muted);
		font-family: var(--font-num);
	}
	.plan {
		font-size: 14px;
		color: var(--muted);
	}
	.note {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		font-size: 14px;
		overflow-wrap: anywhere;
	}
	.note [role='img'] {
		display: flex;
		padding-top: 2px;
		color: var(--muted);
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
