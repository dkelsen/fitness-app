<!--
	One Exercise in a list: its name, and on the right a TIMED tag, its primary Muscle and a
	⋮ menu. Under a Muscle heading, pass `muscle={false}`: the heading already names it.
	Its one item action (Delete, Archive or Restore, see item-action.ts) is in the ⋮ menu and
	behind a right-to-left swipe.
-->
<script lang="ts" module>
	import type { ExerciseLibrary } from './exercises.js';
	import { deviceExercises } from '#lib/device-store.js';

	/** One library for every row. */
	let shared: Promise<ExerciseLibrary> | undefined;
</script>

<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import OverflowMenu from '#lib/components/OverflowMenu.svelte';
	import SwipeRow from '#lib/components/SwipeRow.svelte';
	import type { Exercise } from './exercises.js';
	import { itemAction } from './item-action.js';
	import { muscleName } from './muscles.js';

	/** 24px icon paths for the swipe, drawn with a 2px stroke. */
	const icons = {
		delete: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
		archive: 'M3 4h18v4H3zM5 8v12h14V8M10 12h4',
		restore: 'M3 4h18v4H3zM5 8v12h14V8M12 18v-6M9 14l3-3 3 3'
	};

	let {
		exercise,
		dim = false,
		muscle = true
	}: { exercise: Exercise; dim?: boolean; muscle?: boolean } = $props();

	let library = $state<ExerciseLibrary>();
	onMount(async () => {
		shared ??= deviceExercises();
		library = await shared;
	});

	const action = $derived(library && itemAction(library, exercise));
</script>

{#snippet line()}
	<a class="row" class:dim draggable="false" href={resolve('/exercises/[id]', { id: exercise.id })}>
		<span class="name">{exercise.name}</span>
		<span class="side">
			{#if exercise.timed}<span class="tag">TIMED</span>{/if}
			{#if muscle}{exercise.primaryMuscle ? muscleName(exercise.primaryMuscle) : '—'}{/if}
		</span>
	</a>
{/snippet}

{#if action}
	<SwipeRow
		class="exrow"
		label={action.label}
		icon={icons[action.kind]}
		danger={action.danger}
		run={action.run}
	>
		<div class="with-menu">
			{@render line()}
			<OverflowMenu
				name={`row-menu:${exercise.id}`}
				label={`More actions for ${exercise.name}`}
				items={[{ label: action.label, danger: action.danger, run: action.run }]}
			/>
		</div>
	</SwipeRow>
{:else}
	<div class="exrow">{@render line()}</div>
{/if}

<style>
	.with-menu {
		display: flex;
		align-items: center;
	}
	.row {
		flex: 1;
		min-width: 0;
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 12px;
		width: 100%;
		padding: 13px 0;
		text-align: left;
		text-decoration: none;
		color: inherit;
	}
	/* A line only between two rows; the last row in a list has none. */
	:global(.exrow + .exrow) {
		border-top: 1px solid var(--line);
	}
	.name {
		font-size: 17px;
		font-weight: 500;
	}
	.side {
		flex: none;
		font: 12px var(--font-num);
		color: var(--muted);
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}
	.tag {
		color: var(--muted);
		margin-right: 6px;
	}
	.dim .name {
		color: var(--muted);
	}
</style>
