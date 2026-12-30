<script lang="ts">
	import { page } from '$app/state';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { inSupersets } from '#lib/programs/programs.js';
	import SetBoxes from '#lib/training/SetBoxes.svelte';
	import SupersetLink from '#lib/training/SupersetLink.svelte';
	import { keepScroll } from '../../prototype/address.svelte.js';
	import { cycleById, longDate, placeOf, sessionById } from '../../prototype/fixtures.js';

	keepScroll();

	const session = $derived(sessionById(page.url.searchParams.get('id')));
	const cycle = $derived(cycleById(session?.cycleId));
</script>

<Scaffold
	title={session?.name ?? 'Nothing here'}
	subtitleLead={session && longDate(session.date)}
	subtitle={session && placeOf(session)}
	back
>
	{#if session}
		{#if cycle}
			<p class="lead">
				{cycle.program}{cycle.archived ? ' · Archived' : ''}
				{#if session.redone}<br />This Cycle Day was redone later{/if}
			</p>
		{/if}
		<ul class="cards" aria-label="Exercises">
			{#each inSupersets(session.rows) as group (group[0].id)}
				<li class="card">
					<div
						role={group.length > 1 ? 'group' : undefined}
						aria-label={group.length > 1 ? 'Superset' : undefined}
					>
						{#each group as row, at (row.id)}
							{#if at}<SupersetLink />{/if}
							<div class="exercise">
								<p class="name"><span class="letter">{row.label}</span> {row.exercise}</p>
								<div class="sets"><SetBoxes exercise={row.exercise} boxes={row.boxes} /></div>
								{#if row.note}
									<p class="note"><span class="label">Lifting Session Note</span>{row.note}</p>
								{/if}
							</div>
							{#each row.swappedOut as old (old.id)}
								<div class="exercise">
									<p class="name">{old.exercise}</p>
									<p class="plan">Swapped out</p>
									<div class="sets"><SetBoxes exercise={old.exercise} boxes={old.boxes} /></div>
								</div>
							{/each}
						{/each}
					</div>
				</li>
			{/each}
		</ul>
	{/if}
</Scaffold>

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
	.cards p {
		margin: 0;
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
	.note {
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding-top: 10px;
		font-size: 14px;
	}
</style>
