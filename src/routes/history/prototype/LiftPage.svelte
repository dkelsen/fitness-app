<script lang="ts">
	import { FORWARD_ICON } from '#lib/components/icons.js';
	import IconButton from '#lib/components/IconButton.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import TextButton from '#lib/components/TextButton.svelte';
	import Chart from './Chart.svelte';
	import { dayOf, heaviest, heaviestOf, textOf, threeMonthsOf, type Lift } from './data.js';
	import { keepScroll } from './scroll.js';

	let { lift }: { lift: Lift } = $props();

	keepScroll();

	const FIRST_CARDS = 5;
	const MEASURED = {
		weight: 'Heaviest Set each day, kg',
		reps: 'Most reps each day',
		seconds: 'Longest Set each day, s'
	};
	const PREVIOUS_ICON = { d: 'M15 6l-6 6 6 6' };

	let filter = $state<'recent' | 'all'>('recent');
	let chosen = $state<string>();
	let cards = $state(FIRST_CARDS);

	const recent = $derived(threeMonthsOf(lift));
	const filtered = $derived(recent.length > 0 && recent.length < lift.times.length);
	const times = $derived(filtered && filter === 'recent' ? recent : lift.times);
	const at = $derived.by(() => {
		const found = times.findIndex((time) => time.date === chosen);
		return found < 0 ? times.length - 1 : found;
	});
	const picked = $derived(times[at]);
	const newest = $derived(lift.times.toReversed());
	const shown = $derived(
		Math.max(cards, newest.findIndex((time) => time.date === picked.date) + 1)
	);

	function choose(index: number) {
		cards = shown;
		chosen = times[index].date;
	}

	function show(next: 'recent' | 'all') {
		cards = shown;
		filter = next;
		if (next === 'recent' && !recent.some((time) => time.date === chosen)) chosen = undefined;
	}
</script>

<Scaffold title={lift.name} back>
	<dl class="summary">
		<div>
			<dt>Latest</dt>
			<dd>{textOf(lift, heaviest(lift.times.at(-1)!.sets))}</dd>
		</div>
		<div>
			<dt>Best</dt>
			<dd>{textOf(lift, heaviestOf(lift.times))}</dd>
		</div>
	</dl>

	<div class="above">
		<p>{MEASURED[lift.measure]}</p>
		<div class="filter" role="group" aria-label="Period of the chart">
			{#if filtered}
				<button
					class="state-layer"
					aria-pressed={filter === 'recent'}
					onclick={() => show('recent')}
				>
					3 months
				</button>
				<span aria-hidden="true">|</span>
				<button class="state-layer" aria-pressed={filter === 'all'} onclick={() => show('all')}>
					All
				</button>
			{/if}
		</div>
	</div>

	<Chart {lift} {times} {at} label={MEASURED[lift.measure]} {choose} />

	<div class="readout">
		{#if lift.times.length > 1}
			<div class="arrow">
				<IconButton
					label="Earlier Lifting Session"
					icon={PREVIOUS_ICON}
					off={at === 0}
					onclick={() => choose(at - 1)}
				/>
			</div>
		{/if}
		<p aria-live="polite" aria-atomic="true">
			<b>{textOf(lift, heaviest(picked.sets))}</b>
			<span>{dayOf(picked.date)}</span>
		</p>
		{#if lift.times.length > 1}
			<div class="arrow">
				<IconButton
					label="Later Lifting Session"
					icon={FORWARD_ICON}
					align="end"
					off={at === times.length - 1}
					onclick={() => choose(at + 1)}
				/>
			</div>
		{/if}
	</div>

	<h2>History</h2>
	<ul>
		{#each newest.slice(0, shown) as time (time.date)}
			<li class:chosen={time.date === picked.date} aria-current={time.date === picked.date}>
				<h3>{dayOf(time.date)}</h3>
				<p>
					{#each time.sets as set, number (number)}
						<span class:point={set === heaviest(time.sets)}>{textOf(lift, set)}</span>
					{/each}
				</p>
			</li>
		{/each}
	</ul>
	{#if shown < newest.length}
		<div class="more">
			<TextButton onclick={() => (cards = newest.length)}>Show all</TextButton>
		</div>
	{/if}
</Scaffold>

<style>
	.summary {
		display: grid;
		grid-template-columns: 1fr 1fr;
		margin: 0;
	}
	.summary div + div {
		padding-left: 20px;
		border-left: 1px solid var(--line);
	}
	dt {
		font-size: 14px;
		color: var(--muted);
	}
	dd {
		margin: 0;
		font: 700 24px var(--font-num);
		white-space: nowrap;
	}
	.above {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 4px;
		margin: 8px 0 4px;
		white-space: nowrap;
	}
	.above p {
		margin: 0;
		font-size: 13px;
		color: var(--muted);
	}
	.filter {
		display: flex;
		justify-content: flex-end;
		align-items: center;
		gap: 4px;
		height: 48px;
		margin-right: -8px;
		color: var(--line);
	}
	.filter button {
		min-width: 48px;
		min-height: 48px;
		padding: 0 8px;
		border-radius: var(--radius);
		font-size: 14px;
		color: var(--muted);
	}
	.filter button[aria-pressed='true'] {
		color: var(--accent);
		font-weight: 700;
	}
	.readout {
		display: flex;
		align-items: center;
		margin: 12px -16px 0;
	}
	.arrow :global(.icon-button) {
		width: 56px;
		height: 56px;
		border-radius: 28px;
		background-color: var(--raised);
	}
	.arrow :global(.icon-button:not(.off):active) {
		background-image: linear-gradient(var(--state-pressed), var(--state-pressed));
	}
	.readout p {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		min-width: 0;
		margin: 0;
		white-space: nowrap;
		font-size: 14px;
		color: var(--muted);
	}
	b {
		font: 700 28px var(--font-num);
		color: var(--ink);
	}
	h2 {
		margin: 28px 0 12px;
		font-size: 18px;
	}
	ul {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		padding: 12px 10px;
		border: 1px solid transparent;
		border-radius: var(--radius);
		background: var(--surface);
	}
	li.chosen {
		border-color: var(--accent);
	}
	h3 {
		margin: 0 0 8px;
		font-size: 14px;
		font-weight: 500;
		color: var(--muted);
	}
	li p {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 4px;
		margin: 0;
		font: 13px var(--font-num);
	}
	li span {
		min-width: 76px;
		padding: 2px 4px;
		border-radius: var(--radius);
		background: var(--surface-container);
		text-align: center;
		color: var(--muted);
	}
	li .point {
		font-weight: 700;
		color: var(--ink);
	}
	.more {
		display: flex;
		justify-content: center;
		margin-top: 12px;
	}
</style>
