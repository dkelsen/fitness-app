<script lang="ts">
	import OverflowMenu from '#lib/components/OverflowMenu.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import TextButton from '#lib/components/TextButton.svelte';
	import { setParts } from '#lib/training/set-values.js';
	import SetBoxes from '#lib/training/SetBoxes.svelte';
	import Chart from './Chart.svelte';
	import {
		dayOf,
		heaviest,
		heaviestOf,
		periodsOf,
		textOf,
		type Lift,
		type Period,
		type Time
	} from './data.js';
	import { keepScroll } from './scroll.js';

	let { lift }: { lift: Lift } = $props();

	keepScroll();

	const FIRST_CARDS = 5;
	const MEASURED = {
		weight: 'Heaviest Set (kg)',
		reps: 'Most reps',
		seconds: 'Longest Set (s)'
	};

	let period = $state<string>();
	let chosen = $state<string>();
	let cards = $state(FIRST_CARDS);

	const periods = $derived(periodsOf(lift));
	const current = $derived(periods.find((one) => one.label === period) ?? periods[0]);
	const times = $derived(current.times);
	const at = $derived.by(() => {
		const found = times.findIndex((time) => time.date === chosen);
		return found < 0 ? times.length - 1 : found;
	});
	const picked = $derived(times[at]);
	const newest = $derived(lift.times.toReversed());

	function choose(index: number) {
		chosen = times[index].date;
	}

	function show(next: Period) {
		period = next.label;
		if (!next.times.some((time) => time.date === chosen)) chosen = undefined;
	}

	const boxes = (time: Time) =>
		time.sets.map((set, index) => ({
			number: index + 1,
			logged: { weight: String(set.weight ?? ''), count: String(set.count) },
			text: textOf(lift, set),
			parts: setParts(set, lift.measure === 'seconds')
		}));

	const summary = $derived([
		{ name: 'Latest', value: textOf(lift, heaviest(lift.times.at(-1)!.sets)) },
		{ name: 'Best', value: textOf(lift, heaviestOf(lift.times)) }
	]);
	const longest = $derived(Math.max(...summary.map((one) => one.value.length)));
</script>

<Scaffold title={lift.name} back>
	<dl class="summary" style:--chars={longest}>
		{#each summary as one (one.name)}
			<div>
				<dt>{one.name}</dt>
				<dd>{one.value}</dd>
			</div>
		{/each}
	</dl>

	<div class="above">
		<h2>{MEASURED[lift.measure]}</h2>
		{#if periods.length > 1}
			<div class="period">
				<OverflowMenu
					name="row-menu:period"
					label="Period"
					chip={current.label}
					items={periods.map((one) => ({
						label: one.label,
						checked: one === current,
						run: () => show(one)
					}))}
				/>
			</div>
		{/if}
	</div>

	<Chart {lift} {times} {at} label={MEASURED[lift.measure]} {choose} />

	<p class="readout">
		<b>{textOf(lift, heaviest(picked.sets))}</b>
		<span>{dayOf(picked.date)}</span>
	</p>

	<h2>History</h2>
	<ul>
		{#each newest.slice(0, cards) as time (time.date)}
			<li>
				<h3>{dayOf(time.date)}</h3>
				<SetBoxes exercise={lift.name} boxes={boxes(time)} />
			</li>
		{/each}
	</ul>
	{#if cards < newest.length}
		<div class="more">
			<TextButton onclick={() => (cards = newest.length)}>Show all</TextButton>
		</div>
	{/if}
</Scaffold>

<style>
	.summary {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
		margin: 0;
	}
	.summary div {
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 12px;
		border-radius: var(--radius);
		background: var(--surface);
		text-align: center;
		container-type: inline-size;
	}
	dt {
		font-size: 14px;
		line-height: 16px;
		color: var(--muted);
	}
	dd {
		margin: 0;
		font: 700 min(26px, calc(100cqi / var(--chars) / 0.6)) / 32px var(--font-num);
		white-space: nowrap;
	}
	.above {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		margin-top: 28px;
		white-space: nowrap;
	}
	.above h2 {
		margin: 0;
	}
	.period {
		margin: -8px 0;
	}
	.readout {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		margin: 22px 0 0;
		white-space: nowrap;
		font-size: 14px;
		line-height: 16px;
		color: var(--muted);
	}
	b {
		font: 700 28px/32px var(--font-num);
		color: var(--ink);
	}
	h2 {
		margin: 28px 0 12px;
		font-size: 18px;
		line-height: 24px;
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
		display: flex;
		flex-direction: column;
		gap: 12px;
		padding: 12px;
		border-radius: var(--radius);
		background: var(--surface);
	}
	h3 {
		margin: 0;
		font-size: 14px;
		font-weight: 500;
		line-height: 16px;
		color: var(--muted);
	}
	.more {
		display: flex;
		justify-content: center;
		margin-top: 8px;
	}
</style>
