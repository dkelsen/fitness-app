<script lang="ts">
	import { resolve } from '$app/paths';
	import { listKeys } from '#lib/components/list-keys.js';
	import ButtonGroup from '#lib/components/ButtonGroup.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { keepScroll, query, variantNow } from './address.svelte.js';
	import Chart from './Chart.svelte';
	import { longDate, plural, shortDate, withoutThisYear } from './fixtures.js';
	import {
		bestOf,
		changeFrom,
		heaviest,
		periodsOf,
		progressOf,
		type Lift,
		type Period,
		type Time
	} from './lifts.js';
	import { periods } from './memory.svelte.js';

	let { lift }: { lift: Lift } = $props();

	keepScroll();

	const chart = $derived(variantNow() === 'E');
	const period = $derived(periods[lift.id] ?? '3');
	const progress = $derived(progressOf(lift, period));
	const PERIODS: { value: Period; label: string }[] = [
		{ value: '3', label: '3 months' },
		{ value: '12', label: '1 year' },
		{ value: 'all', label: 'All' }
	];
	const offered = $derived(periodsOf(lift));

	const hrefOf = (time: Time) =>
		resolve(`/history/${lift.id}/${time.session.id}?${query()}` as '/history');

	const day = (date: string) => withoutThisYear(longDate(date));

	const measured = $derived(
		lift.measure === 'weight'
			? 'Heaviest Set, kg'
			: lift.measure === 'reps'
				? 'Most reps in one Set'
				: 'Longest Set, seconds'
	);

	const cards = $derived([
		{ label: 'Best ever', time: bestOf(lift) },
		{ label: 'Latest', time: lift.times[0] }
	]);
</script>

<Scaffold title={lift.name} subtitle={`Done ${plural(lift.times.length, 'time')}`} back>
	{#if chart}
		{#if offered.length > 1}
			<div class="periods">
				<ButtonGroup
					label="Period"
					options={PERIODS.filter((option) => offered.includes(option.value))}
					bind:value={() => period, (value) => (periods[lift.id] = value)}
				/>
			</div>
		{/if}
		<div class="answer" aria-live="polite">
			<p class="numbers">{progress.answer}</p>
			{#if progress.claim}<p class="claim">{progress.claim}</p>{/if}
			<p class="support">{progress.dates}</p>
		</div>
		{#if progress.shown.length}
			<h2 class="label measured">{measured}</h2>
			<Chart {lift} times={progress.shown} />
		{/if}
		<div class="cards">
			{#each cards as card (card.label)}
				<a class="card state-layer" href={hrefOf(card.time)}>
					<span class="label">{card.label}</span>
					<b>{heaviest(card.time).text}</b>
					<span class="support">{day(card.time.session.date)}</span>
					{#if lift.ranged}<span class="support">{card.time.range}</span>{/if}
				</a>
			{/each}
		</div>
		<h2 class="label">All times</h2>
	{/if}
	<div class="times">
		{#each lift.times as time, at (time.session.id)}
			{@const before = lift.times[at + 1]}
			<div class="time-row" {@attach listKeys('.time-row')}>
				<a class="row state-layer" href={hrefOf(time)}>
					<span class="head">
						<span>{day(time.session.date)}</span>
						{#if chart}
							<span class="value">{heaviest(time).text}</span>
						{/if}
					</span>
					{#if !chart}
						<span class="sets">
							{#each time.sets as set, number (number)}<span>{set.text}</span>{/each}
						</span>
						<span class="change">{changeFrom(lift, time, before)}</span>
					{/if}
					{#if lift.ranged}
						<span class="support">
							{time.range}{before && before.range !== time.range
								? ` · was ${before.range.replace(/^(Rep|Time) Range /, '').replace(/^No /, 'no ')}`
								: ''}
						</span>
					{/if}
				</a>
			</div>
		{/each}
	</div>
	<p class="since">First done {shortDate(lift.times.at(-1)!.session.date)}</p>
</Scaffold>

<style>
	.periods {
		margin-bottom: 16px;
	}
	.answer {
		margin-bottom: 16px;
	}
	.answer p {
		margin: 0;
	}
	.numbers {
		font-size: 22px;
		font-weight: 700;
		line-height: 1.3;
	}
	.claim {
		font: 700 16px var(--font-num);
	}
	h2.measured {
		margin-top: 20px;
	}
	h2 {
		margin: 0 0 8px;
		font-weight: 400;
	}
	.cards {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
		margin: 16px 0 28px;
	}
	.card {
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 12px;
		border-radius: var(--radius);
		background-color: var(--surface);
		text-decoration: none;
	}
	.card:active {
		background-image: linear-gradient(var(--state-pressed), var(--state-pressed));
	}
	b {
		font: 700 20px var(--font-num);
	}
	.support,
	.since {
		font-size: 14px;
		color: var(--muted);
	}
	.time-row + .time-row {
		border-top: 1px solid var(--line);
	}
	.row {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 4px;
		min-height: 56px;
		margin: 0 calc(-1 * var(--page-margin));
		padding: 12px var(--page-margin);
		text-decoration: none;
	}
	.head {
		display: flex;
		justify-content: space-between;
		font-size: 14px;
		color: var(--muted);
	}
	.value {
		font-family: var(--font-num);
		color: var(--ink);
	}
	.sets {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		row-gap: 4px;
		font: 600 16px var(--font-num);
	}
	.change {
		font-size: 14px;
	}
	.since {
		text-align: center;
	}
</style>
