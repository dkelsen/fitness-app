<script lang="ts">
	import { inSupersets, planOf, type PlanRow } from '#lib/programs/programs.js';

	import SetBoxes from './SetBoxes.svelte';
	import type { CycleDayResult } from './training.js';

	let { exercises }: { exercises: (PlanRow | CycleDayResult)[] } = $props();
</script>

<ul class="cards" aria-label="Exercises">
	{#each inSupersets(exercises) as group (group[0].id)}
		<li class="card">
			{#if group.length > 1}<p class="label superset">Superset</p>{/if}
			{#each group as row (row.id)}
				<div class="exercise">
					<p class="name"><span class="letter">{row.label}</span> {row.exercise}</p>
					{#if 'boxes' in row}
						<div class="sets"><SetBoxes exercise={row.exercise} boxes={row.boxes} /></div>
					{:else}
						<p class="plan">{planOf(row)}</p>
					{/if}
				</div>
				{#if 'swappedOut' in row}
					{#each row.swappedOut as old (old.id)}
						<div class="exercise">
							<p class="name">{old.exercise}</p>
							<p class="plan">Swapped out</p>
							<div class="sets"><SetBoxes exercise={old.exercise} boxes={old.boxes} /></div>
						</div>
					{/each}
				{/if}
			{/each}
		</li>
	{/each}
</ul>

<style>
	.cards {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.card {
		padding: 16px;
		border-radius: var(--radius);
		background: var(--surface);
	}
	p {
		margin: 0;
	}
	.superset {
		margin-bottom: 8px;
		color: var(--accent);
	}
	.exercise + .exercise {
		margin-top: 20px;
	}
	.name {
		font-size: 17px;
		font-weight: 600;
		line-height: 1.4;
		overflow-wrap: anywhere;
	}
	.letter {
		margin-right: 4px;
		font: 14px var(--font-num);
		color: var(--muted);
	}
	.sets {
		margin-top: 10px;
	}
	.plan {
		margin-top: 4px;
		font-size: 14px;
		color: var(--muted);
	}
</style>
