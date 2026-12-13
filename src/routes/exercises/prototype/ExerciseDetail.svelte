<!--
	PROTOTYPE. What one Exercise shows: its Muscles, how a Set of it is logged, and the last
	Sets. Actions: Edit, and Delete (unused) or Archive (used). An archived Exercise can only
	be restored; edit it after restoring.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { groupOf, historyOf, isUsed, remove, type Exercise } from './data.svelte.js';

	let {
		exercise,
		onedit,
		ondeleted
	}: { exercise: Exercise; onedit: () => void; ondeleted: () => void } = $props();

	const used = $derived(isUsed(exercise));
	const logged = $derived(historyOf(exercise));
	const unit = $derived(exercise.timed ? '' : ' kg');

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
		Archived: hidden when picking Exercises. Past Sessions still show it. Restore it to edit it or
		use it again.
		<button onclick={() => (exercise.archived = false)}>Restore</button>
	</div>
{/if}

<dl>
	<dt class="label">Primary muscle</dt>
	<dd>
		{#if exercise.primary}{exercise.primary}{:else}<button class="add" onclick={onedit}>
				+ Add Muscles
			</button>{/if}
	</dd>
	{#if exercise.secondary.length}
		<dt class="label">Secondary muscle(s)</dt>
		<dd>{exercise.secondary.join(' · ')}</dd>
	{/if}
	<dt class="label">Logged as</dt>
	<dd>{exercise.timed ? 'Seconds held' : 'Weight × reps'}</dd>
</dl>

<!-- Round 6: only the last Session, the one that sets today's weights; the rest on the History page. -->
<div class="label recent">Last time{unit ? ' · kg × reps' : ''}</div>
{#if logged.length}
	{#each logged.slice(0, 1) as l (l.date)}
		<div class="session">
			<span class="date">{l.date}</span>
			<span class="sets">{l.sets.join('  ')}</span>
		</div>
	{/each}
	<a class="all" href={resolve('/exercises/[id]/history', { id: exercise.id })}>
		History · {logged.length} Sessions ›
	</a>
{:else}
	<p class="muted none">Not logged yet</p>
{/if}

{#if !exercise.archived}
	<div class="actions">
		<button class="edit" onclick={onedit}>Edit</button>
		{#if !used}
			<button class="quiet" onclick={del}>Delete</button>
		{:else}
			<button class="quiet" onclick={() => (exercise.archived = true)}>Archive</button>
		{/if}
	</div>
{/if}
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
	.recent {
		margin-top: 28px;
	}
	.session {
		display: flex;
		gap: 16px;
		align-items: baseline;
		padding: 10px 0;
		border-bottom: 1px solid var(--line);
	}
	.date {
		flex: 0 0 52px;
		font: 13px var(--font-num);
		color: var(--muted);
	}
	.sets {
		font: 600 15px var(--font-num);
		white-space: pre-wrap;
	}
	.all {
		display: block;
		padding: 12px 0 0;
		color: var(--accent);
		text-decoration: none;
	}
	.none {
		margin: 8px 0 0;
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
