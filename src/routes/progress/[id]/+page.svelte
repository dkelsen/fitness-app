<script lang="ts">
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import FilterChip from '#lib/components/FilterChip.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import TextButton from '#lib/components/TextButton.svelte';
	import { deviceTraining, deviceTimeZone } from '#lib/device-store.js';
	import ProgressCard from '#lib/training/ProgressCard.svelte';
	import SetBoxes from '#lib/training/SetBoxes.svelte';
	import {
		CHART_PERIODS,
		type ChartPeriod,
		type ExerciseProgress,
		type TrainingLog
	} from '#lib/training/training.js';
	import Chart from './Chart.svelte';

	const NEWEST = 5;

	let source = $state.raw<{ training: TrainingLog; exerciseId: string }>();
	let period = $state<ChartPeriod>(CHART_PERIODS[0]);
	let shown = $state.raw<ExerciseProgress | null>();
	let all = $state(false);

	onMount(async () => {
		const exerciseId = page.params.id!;
		source = { training: await deviceTraining(), exerciseId };
	});

	$effect(() =>
		source?.training
			.exerciseProgress(source.exerciseId, deviceTimeZone(), period)
			.live()
			.subscribe((next) => {
				if (next !== undefined) shown = next;
			})
	);

	const days = $derived(shown?.days.slice(0, all ? undefined : NEWEST) ?? []);
</script>

<Scaffold title={shown?.name ?? (shown === null ? 'Nothing here' : '')} back>
	{#if shown}
		<dl>
			{#each [['Latest', shown.latest], ['Best', shown.best]] as [label, value] (label)}
				<ProgressCard>
					<dt>{label}</dt>
					<dd><span style:--chars={value.length}>{value}</span></dd>
				</ProgressCard>
			{/each}
		</dl>
		<section aria-labelledby="chart-name">
			<div class="heading">
				<h2 id="chart-name">{shown.chart.name}</h2>
				<FilterChip
					label={period}
					menu={{
						name: 'row-menu:period',
						label: 'Period',
						items: CHART_PERIODS.map((one) => ({
							label: one,
							checked: one === period,
							run: () => (period = one)
						}))
					}}
				/>
			</div>
			{#key period}
				<Chart {...shown.chart} />
			{/key}
		</section>
		<h2>History</h2>
		<ol>
			{#each days as day (day.date)}
				<li>
					<ProgressCard>
						<h3>{day.date}</h3>
						{#each day.sessions as session, at (at)}
							{#if session.name !== undefined}<p>{session.name}</p>{/if}
							<SetBoxes exercise={shown.name} boxes={session.boxes} />
						{/each}
					</ProgressCard>
				</li>
			{/each}
		</ol>
		{#if days.length < shown.days.length}
			<div class="more">
				<TextButton onclick={() => (all = true)}>Show all</TextButton>
			</div>
		{/if}
	{/if}
</Scaffold>

<style>
	dl {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--card-gap);
		margin: 0;
		text-align: center;
	}
	dt {
		font-size: 14px;
		color: var(--muted);
	}
	dd {
		container-type: inline-size;
		margin: 0;
		font: 700 26px/32px var(--font-num);
		white-space: nowrap;
	}
	dd span {
		font-size: min(1em, calc(100cqi / var(--chars) / 0.6));
	}
	h2 {
		margin: var(--space-lg) 0 var(--space-sm);
		font-size: 18px;
	}
	.heading {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-xs);
		margin: calc(var(--space-lg) - var(--space-xs)) 0 calc(var(--space-xs) * -1);
	}
	.heading h2 {
		margin: 0;
	}
	ol {
		display: flex;
		flex-direction: column;
		gap: var(--card-gap);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	h3 {
		margin: 0;
		font-size: 14px;
		font-weight: 500;
		color: var(--muted);
	}
	p {
		margin: 0;
		font-size: 14px;
		overflow-wrap: anywhere;
	}
	.more {
		display: flex;
		justify-content: center;
		margin-top: var(--space-xs);
	}
</style>
