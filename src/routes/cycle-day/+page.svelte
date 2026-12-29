<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import EmptyCard from '#lib/components/EmptyCard.svelte';
	import OverflowMenu, { type MenuItem } from '#lib/components/OverflowMenu.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { deviceTraining } from '#lib/device-store.js';
	import { back } from '#lib/navigation/browser-history.js';
	import { openAfreshAboveHome } from '#lib/navigation/navigation.js';
	import { askToFinishFirst, showProblem } from '#lib/problem/problem.svelte.js';
	import { loggingPath, placeIn } from '#lib/training/cycle-day-address.js';
	import CycleDayPlan from '#lib/training/CycleDayPlan.svelte';
	import { anotherCycleRuns, offerUndo } from '#lib/training/offer-undo.js';
	import { labelOnPage, outcomeOf } from '#lib/training/start-label.js';
	import type { CycleDayPage, TrainingLog } from '#lib/training/training.js';

	const { cycleId, week, day } = placeIn(page.url.searchParams);
	const place = { cycleId, week, day };

	let training = $state<TrainingLog>();
	let live = $state<Readable<CycleDayPage | null | undefined>>();

	onMount(async () => {
		training = await deviceTraining();
		live = training.cycleDay(place).live();
	});

	let leaving = $state<CycleDayPage>();
	const cycleDay = $derived(leaving ?? $live);

	const logging = $derived(cycleDay && resolve(loggingPath(cycleId, cycleDay)));
	const start = $derived(cycleDay ? labelOnPage(cycleDay) : undefined);

	const subtitleOf = ({ day, state, inProgress }: CycleDayPage) =>
		[`Cycle Day ${day}`, outcomeOf(state, inProgress)].filter(Boolean).join(' ·\u00a0');

	let opening = false;

	async function openLogging() {
		if (!training || !cycleDay || !logging || opening) return;
		const { blockedBy, redoOf } = cycleDay;
		opening = true;
		try {
			if (!blockedBy) return await openAfreshAboveHome(logging);
			const toLog = await training.logging({ ...place, redoOf }).read();
			askToFinishFirst(blockedBy, `start ${(toLog ?? cycleDay).name}`);
		} finally {
			opening = false;
		}
	}

	async function skip() {
		if (!training || !cycleDay || leaving) return;
		const log = training;
		const { name } = cycleDay;
		leaving = cycleDay;
		const skipped = await log.skip(place);
		if (!skipped.ok) {
			leaving = undefined;
			showProblem({ headline: "Couldn't skip", text: skipped.problem });
			return;
		}
		offerUndo(
			{ text: `${name} skipped`, subject: name },
			{ run: () => log.undoSkip(place), spent: () => anotherCycleRuns(log, place) }
		);
		await back();
	}

	const items = $derived.by((): MenuItem[] => {
		if (cycleDay?.canSkip) return [{ label: 'Skip this Cycle Day', run: skip }];
		if (cycleDay?.canRedo) return [{ label: 'Redo this Cycle Day', run: openLogging }];
		return [];
	});
</script>

{#snippet actions()}
	<OverflowMenu name="row-menu:cycle-day" {items} />
{/snippet}

{#snippet startButton()}
	<a
		class="start state-layer"
		href={logging}
		onclick={(event) => {
			if (event.metaKey || event.ctrlKey || event.shiftKey) return;
			event.preventDefault();
			void openLogging();
		}}
	>
		{start}
	</a>
{/snippet}

<Scaffold
	title={cycleDay?.name ?? (cycleDay === null ? 'Nothing here' : '')}
	subtitleLead={cycleDay ? `Cycle Week ${cycleDay.week}` : undefined}
	subtitle={cycleDay ? subtitleOf(cycleDay) : undefined}
	back
	actions={items.length ? actions : undefined}
	footer={start ? startButton : undefined}
>
	{#if cycleDay?.empty}
		<EmptyCard title={cycleDay.empty} />
	{:else if cycleDay}
		<CycleDayPlan exercises={cycleDay.results ?? cycleDay.exercises} />
	{:else if cycleDay === null}
		<p class="lead">This Cycle Day is not in the running Cycle.</p>
	{/if}
</Scaffold>

<style>
	.start {
		display: block;
		padding: 16px;
		border-radius: var(--radius);
		background-color: var(--accent);
		font-size: 16px;
		font-weight: 700;
		text-align: center;
		text-decoration: none;
		color: var(--accent-ink);
	}
	.start:active {
		background-image: linear-gradient(var(--state-pressed), var(--state-pressed));
	}
</style>
