<!-- PROTOTYPE (issue #10, round 5), throwaway: every past Session of one Exercise, newest first. -->
<script lang="ts">
	import { page } from '$app/state';
	import { find, historyOf } from '../../prototype/data.svelte.js';

	const exercise = $derived(find(page.params.id ?? ''));
	const logged = $derived(exercise ? historyOf(exercise) : []);
</script>

<main>
	{#if exercise}
		<div class="label">{exercise.name}</div>
		<h1 class="title">History</h1>
		<p class="lead">
			{logged.length} Sessions{exercise.timed ? '' : ' · kg × reps'}
		</p>
		{#each logged as l (l.date)}
			<div class="session">
				<span class="date">{l.date}</span>
				<span class="sets">{#each l.sets as s, i (i)}<span>{s}</span>{/each}</span>
			</div>
		{/each}
	{:else}
		<h1 class="title">Not found</h1>
	{/if}
</main>

<style>
	main {
		padding: 24px 20px 20px;
	}
	.session {
		display: flex;
		gap: 16px;
		padding: 12px 0;
		border-bottom: 1px solid var(--line);
	}
	.date {
		flex: 0 0 52px;
		font: 13px var(--font-num);
		color: var(--muted);
		padding-top: 2px;
	}
	.sets {
		display: flex;
		flex-direction: column;
		gap: 2px;
		font: 600 15px var(--font-num);
	}
</style>
