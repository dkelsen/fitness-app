<!--
	PROTOTYPE. What one Exercise shows: its Muscles, how it is measured, the last Sets and the
	Workout Days that use it. Actions: Edit, and Delete (unused) or Archive (used).
-->
<script lang="ts">
	import { groupOf, isUsed, remove, type Exercise } from './data.svelte.js';

	let {
		exercise,
		onedit,
		ondeleted
	}: { exercise: Exercise; onedit: () => void; ondeleted: () => void } = $props();

	const used = $derived(isUsed(exercise));

	function del() {
		if (confirm(`Delete ${exercise.name}? It is not used anywhere.`)) {
			remove(exercise);
			ondeleted();
		}
	}
</script>

<div class="label">
	{exercise.primary ? groupOf(exercise.primary) : 'No Muscles yet'}{exercise.timed
		? ' · timed'
		: ''}
</div>
<h1 class="title">{exercise.name}</h1>

{#if exercise.archived}
	<div class="banner">
		Archived: hidden when picking Exercises. Past Sessions still show it.
		<button onclick={() => (exercise.archived = false)}>Restore</button>
	</div>
{/if}

<dl>
	<dt class="label">Primary</dt>
	<dd>
		{#if exercise.primary}{exercise.primary}{:else}<button class="add" onclick={onedit}>
				+ Add Muscles
			</button>{/if}
	</dd>
	{#if exercise.secondary.length}
		<dt class="label">Also works</dt>
		<dd>{exercise.secondary.join(' · ')}</dd>
	{/if}
	<dt class="label">Measured in</dt>
	<dd>{exercise.timed ? 'Seconds held' : 'Reps, with optional weight'}</dd>
	<dt class="label">Last time</dt>
	<dd>
		{#if exercise.last}
			<span class="num">{exercise.last.sets}</span>
			<span class="muted">{exercise.last.date}{exercise.timed ? '' : ' · kg'}</span>
		{:else}<span class="muted">Not logged yet</span>{/if}
	</dd>
	<dt class="label">In your Program</dt>
	<dd>
		{#each exercise.usedIn as day (day)}<div>{day}</div>{:else}<span class="muted">
				Not in a Workout Day
			</span>{/each}
	</dd>
</dl>

<div class="actions">
	<button class="edit" onclick={onedit}>Edit</button>
	{#if !used}
		<button class="quiet" onclick={del}>Delete</button>
	{:else if !exercise.archived}
		<button class="quiet" onclick={() => (exercise.archived = true)}>Archive</button>
	{/if}
</div>
{#if used && !exercise.archived}
	<p class="muted small">
		Used in a Program or a past Session, so it can be archived but not deleted.
	</p>
{/if}

<style>
	dl {
		margin: 20px 0 0;
	}
	dt {
		margin-top: 16px;
	}
	dd {
		margin: 4px 0 0;
		font-size: 17px;
	}
	.num {
		font: 600 16px var(--font-num);
		display: block;
	}
	.muted {
		color: var(--muted);
	}
	.small {
		font-size: 13px;
	}
	.add {
		color: var(--accent);
	}
	.banner {
		margin-top: 12px;
		padding: 12px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		color: var(--muted);
		font-size: 14px;
	}
	.banner button {
		display: block;
		margin-top: 6px;
		color: var(--accent);
	}
	.actions {
		display: flex;
		gap: 8px;
		margin-top: 28px;
	}
	.actions button {
		flex: 1;
		padding: 12px;
		border-radius: var(--radius);
		border: 1px solid var(--line);
	}
	.edit {
		background: var(--surface);
	}
	.quiet {
		color: var(--muted);
	}
</style>
