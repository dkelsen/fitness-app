<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import EmptyCard from '#lib/components/EmptyCard.svelte';
	import OverflowMenu from '#lib/components/OverflowMenu.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { deviceTraining } from '#lib/device-store.js';
	import { back } from '#lib/navigation/browser-history.js';
	import { showProblem } from '#lib/problem/problem.svelte.js';
	import { showSnackbar } from '#lib/snackbar/snackbar.svelte.js';
	import { pathTo, placeIn } from '#lib/training/cycle-day-address.js';
	import { forgetWeek, keepWeek } from '#lib/training/kept-week.js';
	import CycleDayPlan from '#lib/training/CycleDayPlan.svelte';
	import type { CycleDayPage, TrainingLog } from '#lib/training/training.js';

	const place = placeIn(page.url.searchParams);

	let training = $state<TrainingLog>();
	let live = $state<Readable<CycleDayPage | null | undefined>>();

	onMount(async () => {
		keepWeek(place);
		training = await deviceTraining();
		live = training.cycleDay(place).live();
	});

	let leaving = $state<CycleDayPage>();
	const cycleDay = $derived(leaving ?? $live);

	const start = $derived(
		cycleDay?.inProgress ? 'Resume' : cycleDay?.canStart ? 'Start' : undefined
	);

	const subtitleOf = ({ day, state }: CycleDayPage) =>
		`Cycle Day ${day}${state === 'skipped' ? ' · Skipped' : ''}`;

	async function undo(log: TrainingLog) {
		const undone = await log.undoSkip(place);
		if (!undone.ok) showProblem({ headline: "Couldn't undo", text: undone.problem });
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
		forgetWeek();
		showSnackbar({
			text: `${name} skipped`,
			subject: name,
			action: { label: 'Undo', run: () => undo(log) }
		});
		await back();
	}
</script>

{#snippet actions()}
	<OverflowMenu name="row-menu:cycle-day" items={[{ label: 'Skip this Cycle Day', run: skip }]} />
{/snippet}

<Scaffold
	title={cycleDay?.name ?? (cycleDay === null ? 'Nothing here' : '')}
	subtitleLead={cycleDay ? `Cycle Week ${cycleDay.week}` : undefined}
	subtitle={cycleDay ? subtitleOf(cycleDay) : undefined}
	back
	actions={cycleDay?.canSkip ? actions : undefined}
>
	{#if cycleDay?.empty}
		<EmptyCard title={cycleDay.empty} />
	{:else if cycleDay}
		<CycleDayPlan exercises={cycleDay.exercises} />
		{#if start}
			<div class="start">
				<a
					class="state-layer"
					href={resolve(pathTo('/logging', place))}
					data-sveltekit-replacestate
				>
					{start}
				</a>
			</div>
		{/if}
	{:else if cycleDay === null}
		<p class="lead">This Cycle Day is not in the running Cycle.</p>
	{/if}
</Scaffold>

<style>
	.start {
		position: sticky;
		bottom: 0;
		margin: 0 calc(-1 * var(--page-margin));
		padding: 12px var(--page-margin);
		background: var(--bg);
	}
	.start a {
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
</style>
