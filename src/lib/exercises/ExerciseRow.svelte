<!--
	One Exercise in a list, laid out as an M3 list item: the name as the headline, its
	primary Muscle as supporting text on the line below, and a ⋮ menu as the one trailing
	element. The ⋮ is centred on the row; on a row 88px or taller (three lines: a name that
	wraps, then the Muscle) it sits at the top, as M3 lists top-align such rows. Under a Muscle heading, pass `muscle={false}`: the heading already names it.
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
	import { ACTION_ICONS, itemAction } from './item-action.js';
	import { muscleName } from './muscles.js';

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

	/** The row's height, kept current as the name wraps (Svelte measures with a ResizeObserver). */
	let height = $state(0);
	/** M3: a list item 88dp or taller, or of three or more lines, top-aligns its elements. */
	const tall = $derived(height >= 88);
</script>

{#snippet line()}
	<a
		class="row"
		class:dim
		draggable="false"
		href={resolve('/exercises/[id]', { id: exercise.id })}
		bind:clientHeight={height}
	>
		<span class="name">{exercise.name}</span>
		{#if muscle && exercise.primaryMuscle}
			<span class="support">{muscleName(exercise.primaryMuscle)}</span>
		{/if}
	</a>
{/snippet}

{#if action}
	<SwipeRow
		class="exrow"
		label={action.label}
		icon={ACTION_ICONS[action.kind]}
		danger={action.danger}
		run={action.run}
	>
		<div class="with-menu" class:tall>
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
	.with-menu.tall {
		align-items: flex-start;
	}
	.row {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 2px;
		width: 100%;
		min-height: 48px;
		padding: 12px 0;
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
		overflow-wrap: anywhere;
	}
	.support {
		font-size: 14px;
		color: var(--muted);
	}
	.dim .name {
		color: var(--muted);
	}
</style>
