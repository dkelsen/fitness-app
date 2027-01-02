<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { FORWARD_ICON } from '#lib/components/icons.js';
	import { exerciseCount } from '#lib/exercises/browse.js';
	import { resolve } from '$app/paths';
	import { loggingPath, pathTo } from './cycle-day-address.js';
	import { isInProgress, labelOnCard, outcomeOf } from './start-label.js';
	import { blockerOf } from './state.js';
	import { startUnlessBlocked } from './start-unless-blocked.js';
	import type { RunningCycle } from './training.js';

	let { cycle }: { cycle: RunningCycle } = $props();

	let chosen = $state<number>();
	const week = $derived(chosen ?? cycle.currentWeek);
	const days = $derived(cycle.weeks[week - 1] ?? []);

	const showWhenChosen = (on: boolean) => (button: HTMLElement) => {
		if (on) button.scrollIntoView({ block: 'nearest', inline: 'center' });
	};
</script>

<p class="lead">{cycle.program}</p>
<p class="label heading" id="cycle-week">Cycle Week</p>
<div class="weeks" role="group" aria-labelledby="cycle-week">
	{#each cycle.weeks, at (at)}
		{@const on = week === at + 1}
		<button
			class="week"
			aria-label={`Cycle Week ${at + 1}`}
			aria-pressed={on}
			onclick={() => (chosen = at + 1)}
			{@attach showWhenChosen(on)}
		>
			{at + 1}
		</button>
	{/each}
</div>
<ul aria-label={`Cycle Days of Cycle Week ${week}`}>
	{#each days as day (day.day)}
		{@const place = { cycleId: cycle.id, week, day: day.day }}
		{@const start = labelOnCard(day, cycle.inProgress)}
		{@const outcome = outcomeOf(day.state, isInProgress(day, cycle.inProgress))}
		<li>
			<a
				class="card state-layer"
				class:over={outcome}
				class:skipped={outcome === 'Skipped'}
				href={resolve(pathTo('/cycle-day', place))}
			>
				<span class="text">
					<span class="label">
						Cycle Day {day.day}
						{#if day.state === 'next' && start !== 'Resume'}<span class="next">· Next</span>{/if}
					</span>
					<span class="name">{day.name}</span>
					<span class="count">{exerciseCount(day.exercises)}</span>
				</span>
				<span class="side">
					{#if start}{:else if outcome}{outcome}{:else}<Icon icon={FORWARD_ICON} />{/if}
				</span>
			</a>
			{#if start}
				<a
					class="start state-layer"
					href={resolve(loggingPath(cycle.id, day))}
					onclick={startUnlessBlocked(blockerOf(place, cycle.inProgress), day.name)}
				>
					{start}
				</a>
			{/if}
		</li>
	{/each}
</ul>

<style>
	.lead {
		overflow-wrap: anywhere;
	}
	.heading {
		margin: 0;
		color: var(--accent);
	}
	.weeks {
		display: flex;
		gap: 8px;
		overflow-x: auto;
		margin: 0 calc(-1 * var(--page-margin)) 20px;
		padding: 8px var(--page-margin);
		scroll-padding-inline: var(--page-margin);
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
	.week:active {
		background-image: linear-gradient(var(--state-pressed), var(--state-pressed));
	}
	.week[aria-pressed='true'] {
		box-shadow: inset 0 0 0 2px var(--accent);
		color: var(--accent);
	}
	@media (prefers-reduced-motion: no-preference) {
		.weeks {
			scroll-behavior: smooth;
		}
	}
	ul {
		display: flex;
		flex-direction: column;
		gap: var(--card-gap);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		position: relative;
	}
	.card {
		display: flex;
		align-items: center;
		gap: 16px;
		min-height: 112px;
		padding: 16px;
		border: 1px solid var(--surface);
		border-radius: var(--radius);
		background-color: var(--surface);
		color: inherit;
		text-decoration: none;
	}
	.card.skipped {
		border-color: var(--line);
		background-color: transparent;
	}
	.text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.side {
		flex: none;
		display: grid;
		place-items: center;
		width: 80px;
		font-size: 14px;
		color: var(--muted);
	}
	.start {
		position: absolute;
		top: 50%;
		right: 16px;
		display: grid;
		place-items: center;
		min-width: 80px;
		height: 48px;
		margin-top: -24px;
		padding: 0 12px;
		border-radius: var(--radius);
		background-color: var(--line);
		font-weight: 700;
		color: var(--accent);
		text-decoration: none;
	}
	.start:active,
	.card:active {
		background-image: linear-gradient(var(--state-pressed), var(--state-pressed));
	}
	.next {
		white-space: nowrap;
	}
	.name {
		font-size: 24px;
		font-weight: 700;
		line-height: 1.2;
		overflow-wrap: anywhere;
	}
	.over .name {
		color: var(--muted);
	}
	.count {
		color: var(--muted);
	}
</style>
