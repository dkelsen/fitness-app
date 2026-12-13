<!--
	PROTOTYPE. What one Exercise shows: its Muscles and how a Set of it is logged.
	Actions: Edit, and Delete (unused) or Archive (used). An archived Exercise can only
	be restored; edit it after restoring.
-->
<script lang="ts">
	import { groupOf, isUsed, remove, type Exercise } from './data.svelte.js';

	let {
		exercise,
		onedit,
		ondeleted
	}: { exercise: Exercise; onedit: () => void; ondeleted: () => void } = $props();

	const used = $derived(isUsed(exercise));
	const restore = () => (exercise.archived = false);

	function del() {
		if (confirm(`Delete ${exercise.name}? It is not used anywhere.`)) {
			remove(exercise);
			ondeleted();
		}
	}
</script>

<div class="label">{groupOf(exercise.primary ?? '')}{exercise.timed ? ' · timed' : ''}</div>
<h1 class="title">{exercise.name}</h1>

<dl>
	<dt class="label">Primary muscle</dt>
	<dd>{exercise.primary}</dd>
	{#if exercise.secondary.length}
		<dt class="label">Secondary muscle(s)</dt>
		<dd>{exercise.secondary.join(' · ')}</dd>
	{/if}
	<dt class="label">Logged as</dt>
	<dd>{exercise.timed ? 'Seconds held' : 'Weight × reps'}</dd>
</dl>

{#if exercise.archived}
	<!-- Archived: the page looks the same; the one action, Restore, docks at the thumb. -->
	<div class="dock">
		<span>Archived<small>Hidden when picking Exercises</small></span>
		<button onclick={restore}>Restore</button>
	</div>
{:else}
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
	.muted {
		color: var(--muted);
	}
	.small {
		font-size: 13px;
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
	.dock {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 76px;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		padding: 10px 12px 10px 20px;
		background: var(--bg);
	}
	.dock span {
		display: flex;
		flex-direction: column;
		font-weight: 600;
	}
	.dock small {
		font-size: 13px;
		font-weight: 400;
		color: var(--muted);
	}
	.dock button {
		padding: 12px 28px;
		border-radius: var(--radius);
		background: var(--accent);
		color: var(--bg);
		font-weight: 600;
	}
	.quiet {
		color: var(--muted);
	}
</style>
