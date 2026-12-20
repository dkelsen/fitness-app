<script lang="ts" module>
	import type { ExerciseLibrary } from './exercises.js';
	import { deviceExercises } from '#lib/device-store.js';

	let shared: Promise<ExerciseLibrary> | undefined;
</script>

<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import { keepFocusNear } from '#lib/components/focus.js';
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

	let box = $state<HTMLElement>();

	function keepFocus(remove: () => Promise<boolean>): () => Promise<boolean> {
		return () => {
			const item = box?.closest<HTMLElement>('.exrow');
			return item ? keepFocusNear(item, '.exrow', remove) : remove();
		};
	}

	let height = $state(0);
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
		name={exercise.name}
		icon={ACTION_ICONS[action.kind]}
		danger={action.danger}
		run={keepFocus(action.run)}
	>
		<div class="with-menu" class:tall bind:this={box}>
			{@render line()}
			<OverflowMenu
				name={`row-menu:${exercise.id}`}
				label={`More actions for ${exercise.name}`}
				items={[{ label: action.label, danger: action.danger, run: keepFocus(action.run) }]}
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
