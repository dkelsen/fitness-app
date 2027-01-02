<script lang="ts">
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import TextButton from '#lib/components/TextButton.svelte';
	import { deviceTraining } from '#lib/device-store.js';
	import ProgressCard from '#lib/training/ProgressCard.svelte';
	import SetBoxes from '#lib/training/SetBoxes.svelte';
	import type { ExerciseProgress } from '#lib/training/training.js';
	import Chart from './Chart.svelte';

	const NEWEST = 5;

	let progress = $state<Readable<ExerciseProgress | null | undefined>>();
	let all = $state(false);
	let chosen = $state<string>();

	onMount(async () => {
		const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
		progress = (await deviceTraining()).exerciseProgress(page.params.id!, timeZone).live();
	});

	const shown = $derived($progress);
	const days = $derived(shown?.days.slice(0, all ? undefined : NEWEST) ?? []);
	const points = $derived(shown?.chart.points ?? []);
	const at = $derived.by(() => {
		const found = points.findIndex((point) => point.day === chosen);
		return found < 0 ? points.length - 1 : found;
	});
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
			<h2 id="chart-name">{shown.chart.name}</h2>
			<Chart {...shown.chart} {at} choose={(index: number) => (chosen = points[index].day)} />
			<p class="readout">
				<b>{points[at].text}</b>
				<span>{points[at].date}</span>
			</p>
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
	section h2 {
		margin-bottom: 0;
	}
	.readout {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-xs);
		margin-top: var(--space-lg);
		color: var(--muted);
	}
	b {
		font: 700 28px/32px var(--font-num);
		color: var(--ink);
		white-space: nowrap;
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
