<!--
	PROTOTYPE (issue #12): pick an Exercise for a new Prescription. Search the real starter
	list; Archived Exercises are never offered. Picking keeps the sheet open, so you can add
	several in a row; Done closes it.
-->
<script lang="ts">
	import Sheet from '#lib/components/Sheet.svelte';
	import { closeSheet } from '#lib/navigation/navigation.js';
	import { exercises } from './data.svelte.js';

	let { onpick, dayName }: { onpick: (id: string) => void; dayName: string } = $props();

	let query = $state('');
	let added = $state<string[]>([]);
	const found = $derived(
		query.trim()
			? exercises.filter((e) => e.name.toLowerCase().includes(query.trim().toLowerCase()))
			: exercises
	);

	function pick(id: string) {
		onpick(id);
		added.push(id);
	}
</script>

<Sheet label="Add Exercises">
	<div class="head">
		<div>
			<div class="label">Add to {dayName}</div>
			<h2>Exercises</h2>
		</div>
		<button class="done" onclick={() => closeSheet()}>
			Done{added.length ? ` · ${added.length} added` : ''}
		</button>
	</div>
	<!-- svelte-ignore a11y_autofocus -->
	<input placeholder="Search…" bind:value={query} autofocus />
	<div class="list">
		{#each found.slice(0, 80) as e (e.id)}
			<button class="row" onclick={() => pick(e.id)}>
				<span class="name">{e.name}</span>
				<span class="side">
					{#if added.includes(e.id)}<span class="ok">✓ ADDED</span>{/if}
					{#if e.timed}<span class="tag">TIMED</span>{/if}
					{e.muscle}
				</span>
			</button>
		{/each}
		{#if !found.length}
			<p class="none">No match. (Adding a new Exercise from here: same sheet as the library.)</p>
		{/if}
	</div>
</Sheet>

<style>
	.head {
		display: flex;
		justify-content: space-between;
		align-items: end;
		margin-bottom: 12px;
	}
	h2 {
		margin: 2px 0 0;
		font-size: 22px;
	}
	.done {
		background: var(--accent);
		color: var(--accent-ink);
		border-radius: var(--radius);
		padding: 10px 14px;
		font-weight: 600;
	}
	input {
		width: 100%;
		padding: 12px;
		border-radius: var(--radius);
		border: 1px solid var(--line);
		background: var(--surface);
		color: var(--ink);
		font: inherit;
	}
	.list {
		max-height: 55dvh;
		overflow-y: auto;
		margin-top: 8px;
	}
	.row {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		width: 100%;
		padding: 12px 0;
		text-align: left;
	}
	.row + .row {
		border-top: 1px solid var(--line);
	}
	.name {
		font-weight: 500;
	}
	.side {
		flex: none;
		font: 11px var(--font-num);
		color: var(--muted);
		text-transform: uppercase;
		display: flex;
		gap: 6px;
		align-items: center;
	}
	.ok {
		color: var(--accent);
	}
	.tag {
		border: 1px solid var(--line);
		padding: 1px 4px;
		border-radius: 3px;
	}
	.none {
		color: var(--muted);
	}
</style>
