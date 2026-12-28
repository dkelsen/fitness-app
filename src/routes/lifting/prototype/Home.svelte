<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { afterNavigate, beforeNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import EmptyCard from '#lib/components/EmptyCard.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { motionMs } from '#lib/components/motion.js';
	import { snackbarHeight } from '#lib/components/snackbar-height.svelte.js';
	import { goToPage, openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import BusyDialog from './BusyDialog.svelte';
	import StartCycleDialog from './StartCycleDialog.svelte';
	import { bringIntoView, screenMoved } from './tap.js';
	import {
		app,
		cellState,
		cycleProgram,
		inProgress,
		nextCell,
		openDay,
		programOf,
		shownDay,
		startablePrograms
	} from './state.svelte.js';

	const CHEVRON = { d: 'M9 6l6 6-6 6' };
	// PROTOTYPE: ?summary shows version 1b.
	const withSummary = new URLSearchParams(location.search).has('summary');
	const finished = $derived(app.finished && programOf(app.finished.programId));
	const program = $derived(cycleProgram());
	const running = $derived(inProgress());
	const week = $derived(app.homeWeek ?? running?.week ?? nextCell()?.week ?? 1);
	let weeks = $state<HTMLElement>();

	const showWeek = () =>
		weeks
			?.querySelector('[aria-pressed="true"]')
			?.scrollIntoView({ block: 'nearest', inline: 'center' });

	onMount(showWeek);
	$effect(() => {
		if (weeks && week) void tick().then(showWeek);
	});

	$effect(() => {
		if (!snackbarHeight()) return;
		const timer = setTimeout(
			() => {
				bringIntoView(document.querySelector('#page-scroll .primary'));
			},
			motionMs('--motion-exit-duration') + 50
		);
		return () => clearTimeout(timer);
	});

	const isRunning = (day: number) => running?.week === week && running.day === day;

	let wanted = $state('');

	async function start(day: number) {
		screenMoved();
		if (!openDay(week, day)) {
			wanted = shownDay(week, day).name;
			await openSheet('lifting:busy');
			return;
		}
		await goto(resolve('/lifting'));
	}

	async function show(day: number) {
		screenMoved();
		app.viewing = { week, day };
		await goto(resolve('/workout-day'));
	}

	async function newProgram() {
		screenMoved();
		await goToPage('programs');
		await openSheet('program-add');
	}

	const scroller = () => document.getElementById('page-scroll')!;

	beforeNavigate(({ from, to }) => {
		if (from?.url.pathname !== to?.url.pathname) app.homeScroll = scroller().scrollTop;
	});
	afterNavigate(({ type, from, to }) => {
		if (from?.url.pathname === to?.url.pathname) return;
		if (from && !['/workout-day', '/lifting'].includes(from.url.pathname)) app.homeWeek = undefined;
		scroller().scrollTop = type === 'popstate' ? app.homeScroll : 0;
	});
</script>

{#if app.ready && (!app.cycle || !program)}
	{#if finished}
		<EmptyCard
			title="Cycle finished"
			text={finished.name}
			summary={withSummary
				? [
						`${app.finished!.weeks} Cycle Weeks`,
						`${app.finished!.done} of ${app.finished!.total} Workout Days done`
					]
				: undefined}
		/>
	{:else}
		<EmptyCard title="No Cycle running" />
	{/if}
	{#if startablePrograms().length}
		<button
			class="primary filled state-layer"
			onclick={() => {
				screenMoved();
				void openSheet('lifting:start-cycle');
			}}
		>
			Start a Cycle
		</button>
	{:else}
		<button class="primary filled state-layer" onclick={() => void newProgram()}>
			New Program
		</button>
	{/if}
{:else if app.ready && app.cycle && program}
	<p class="lead">{program.name}</p>
	<p class="label weeks-label" id="weeks">Cycle Week</p>
	<div class="weeks" role="group" aria-labelledby="weeks" bind:this={weeks}>
		{#each { length: app.cycle.weeks }, at (at)}
			<button
				class="week filled state-layer"
				aria-label="Cycle Week {at + 1}"
				aria-pressed={week === at + 1}
				onclick={() => {
					screenMoved();
					app.homeWeek = at + 1;
				}}
			>
				{at + 1}
			</button>
		{/each}
	</div>
	<ul>
		{#each { length: program.perWeek }, at (at)}
			{@const number = at + 1}
			{@const day = shownDay(week, number)}
			{@const state = isRunning(number) ? 'upcoming' : cellState(week, number)}
			{@const active = running ? isRunning(number) : state === 'next'}
			<li class={state} class:active>
				<button class="open state-layer" onclick={() => void show(number)}>
					<span class="text">
						<span class="label">
							{`Workout Day ${number}${active && !running ? ' · Next' : ''}`}
						</span>
						<span class="name">{day.name}</span>
						<span class="count">
							{day.rx.length}
							{day.rx.length === 1 ? 'Exercise' : 'Exercises'}
						</span>
					</span>
					{#if state === 'done'}
						<span class="state">Done</span>
					{:else if state === 'skipped'}
						<span class="state">Skipped</span>
					{:else if !active}
						<span class="state"><Icon icon={CHEVRON} /></span>
					{/if}
				</button>
				{#if active}
					<div class="guard">
						<button
							class="primary start filled state-layer"
							aria-label="{running ? 'Resume' : 'Start'} {day.name}"
							onclick={() => void start(number)}
						>
							{running ? 'Resume' : 'Start'}
						</button>
					</div>
				{/if}
			</li>
		{/each}
	</ul>
{/if}

{#if openSheetName() === 'lifting:start-cycle' || (openSheetName() === 'discard' && !app.cycle)}
	<StartCycleDialog picked={app.finished?.programId} />
{/if}

{#if openSheetName() === 'lifting:busy' && running}
	<BusyDialog name={running.name} day={wanted} resume={() => goto(resolve('/lifting'))} />
{/if}

<style>
	.weeks-label {
		color: var(--accent);
	}
	.weeks {
		display: flex;
		gap: 8px;
		overflow-x: auto;
		margin: 8px calc(-1 * var(--page-margin)) 24px;
		padding: 0 var(--page-margin);
		scrollbar-width: none;
	}
	.week {
		flex: none;
		width: 56px;
		height: 48px;
		border-radius: var(--radius);
		background: var(--surface);
		font: 600 16px var(--font-num);
		color: var(--muted);
	}
	.week[aria-pressed='true'] {
		box-shadow: inset 0 0 0 2px var(--accent);
		color: var(--accent);
	}
	ul {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		border-radius: var(--radius);
		background: var(--surface);
		overflow: hidden;
	}
	.open {
		grid-area: 1 / 1;
		display: flex;
		align-items: center;
		gap: 12px;
		border-radius: var(--radius);
		outline-offset: -2px;
		min-width: 0;
		min-height: 112px;
		padding: 16px;
		text-align: left;
	}
	.active .open {
		padding-right: 120px;
	}
	.guard {
		grid-area: 1 / 1;
		place-self: center end;
		padding: 8px 16px 8px 8px;
	}
	.text {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 8px;
		min-width: 0;
	}
	.text .label {
		white-space: nowrap;
	}
	.name {
		font-size: 24px;
		font-weight: 700;
		line-height: 1.2;
	}
	.count {
		color: var(--muted);
	}
	.state {
		display: flex;
		justify-content: center;
		min-width: 88px;
		font-size: 14px;
		color: var(--muted);
	}
	.done .name,
	.skipped .name {
		color: var(--muted);
	}
	.skipped {
		background: none;
		box-shadow: inset 0 0 0 1px var(--line);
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
	.primary.start {
		width: auto;
		min-width: 88px;
		min-height: 48px;
		margin: 0;
		padding: 0 16px;
		background: var(--line);
		color: var(--accent);
		font-size: 15px;
	}
</style>
