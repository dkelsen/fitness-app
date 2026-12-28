<script lang="ts">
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
		<li>
			<span class="label">Cycle Day {day.day}{day.state === 'next' ? ' · Next' : ''}</span>
			<span class="name">{day.name}</span>
			<span class="count">{day.exercises} {day.exercises === 1 ? 'Exercise' : 'Exercises'}</span>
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
		gap: 12px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 8px;
		min-height: 112px;
		padding: 16px;
		border-radius: var(--radius);
		background: var(--surface);
	}
	.name {
		font-size: 24px;
		font-weight: 700;
		line-height: 1.2;
		overflow-wrap: anywhere;
	}
	.count {
		color: var(--muted);
	}
</style>
