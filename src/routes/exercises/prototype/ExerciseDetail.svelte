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

	function del() {
		if (confirm(`Delete ${exercise.name}? It is not used anywhere.`)) {
			remove(exercise);
			ondeleted();
		}
	}
</script>

<!-- Round 8: "archived" is a status, so it sits in the eyebrow like "timed", not in a box. -->
<div class="label">
	{groupOf(exercise.primary ?? '')}{exercise.timed ? ' · timed' : ''}{exercise.archived
		? ' · archived'
		: ''}
</div>
<h1 class="title">{exercise.name}</h1>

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

{#if exercise.archived}
	<!-- Round 8: Restore takes the place of Edit and Archive, with the same note-below layout. -->
	<div class="actions">
		<button class="restore" onclick={() => (exercise.archived = false)}>Restore</button>
	</div>
	<p class="muted small">Hidden when picking Exercises. Restore it to edit it or use it again.</p>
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
	.add {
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
	.restore {
		color: var(--accent);
		border-color: var(--accent) !important;
	}
	.quiet {
		color: var(--muted);
	}
</style>
