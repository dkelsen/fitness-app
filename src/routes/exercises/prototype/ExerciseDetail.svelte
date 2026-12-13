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
		ondeleted,
		look = '1'
	}: { exercise: Exercise; onedit: () => void; ondeleted: () => void; look?: string } = $props();

	const used = $derived(isUsed(exercise));
	const arch = $derived(exercise.archived);
	const restore = () => (exercise.archived = false);

	function del() {
		if (confirm(`Delete ${exercise.name}? It is not used anywhere.`)) {
			remove(exercise);
			ondeleted();
		}
	}
</script>

<!--
	Round 9: four looks for an archived Exercise, switched with ?variant=1..4 on this page.
	1 Status in the eyebrow, Restore where Edit was. 2 Dimmed page, ARCHIVED tag, Restore up top.
	3 One-line strip above the title. 4 Restore docked at the thumb, like the search field.
-->
{#if arch && look === '3'}
	<div class="strip">
		<span><b>Archived</b> · hidden when picking Exercises</span>
		<button onclick={restore}>Restore</button>
	</div>
{/if}
<div class="head" class:dim={arch && look === '2'}>
	<div class="label">
		{groupOf(exercise.primary ?? '')}{exercise.timed ? ' · timed' : ''}{arch && look === '1'
			? ' · archived'
			: ''}
	</div>
	<h1 class="title">{exercise.name}</h1>
</div>
{#if arch && look === '2'}
	<div class="tagrow">
		<span class="tag">ARCHIVED</span>
		<button class="pill" onclick={restore}>Restore</button>
	</div>
{/if}

<dl class:dim={arch && look === '2'}>
	<dt class="label">Primary muscle</dt>
	<dd>{exercise.primary}</dd>
	{#if exercise.secondary.length}
		<dt class="label">Secondary muscle(s)</dt>
		<dd>{exercise.secondary.join(' · ')}</dd>
	{/if}
	<dt class="label">Logged as</dt>
	<dd>{exercise.timed ? 'Seconds held' : 'Weight × reps'}</dd>
</dl>

{#if arch}
	{#if look === '1'}
		<div class="actions">
			<button class="restore" onclick={restore}>Restore</button>
		</div>
		<p class="muted small">Hidden when picking Exercises. Restore it to edit it or use it again.</p>
	{:else if look === '2'}
		<p class="muted small gap">
			Hidden when picking Exercises. Restore it to edit it or use it again.
		</p>
	{:else if look === '4'}
		<div class="dock">
			<span>Archived<small>Hidden when picking Exercises</small></span>
			<button onclick={restore}>Restore</button>
		</div>
	{/if}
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
	.dim {
		opacity: 0.5;
	}
	.tagrow {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin: -16px 0 8px;
	}
	.tag {
		font: 12px var(--font-num);
		letter-spacing: 0.1em;
		padding: 4px 8px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		color: var(--ink);
	}
	.pill {
		padding: 8px 16px;
		border-radius: 999px;
		background: var(--accent);
		color: var(--bg);
		font-weight: 600;
	}
	.gap {
		margin-top: 28px;
	}
	.strip {
		display: flex;
		justify-content: space-between;
		align-items: center;
		/* Sits below the prototype switcher; in the app it would start at the very top. */
		margin: 28px -20px 24px;
		padding: 12px 20px;
		background: var(--surface);
		border-bottom: 1px solid var(--line);
		font-size: 14px;
		color: var(--muted);
	}
	.strip b {
		color: var(--ink);
		font-weight: 600;
	}
	.strip button {
		color: var(--accent);
		font-weight: 600;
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
		border-top: 1px solid var(--line);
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
	.restore {
		color: var(--accent);
		border-color: var(--accent) !important;
	}
	.quiet {
		color: var(--muted);
	}
</style>
