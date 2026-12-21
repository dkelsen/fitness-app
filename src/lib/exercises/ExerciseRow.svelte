<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import { keepFocusNear, noteRowsNear } from '#lib/components/focus.js';
	import { listKeys } from '#lib/components/list-keys.js';
	import { collapse } from '#lib/components/motion.js';
	import OverflowMenu from '#lib/components/OverflowMenu.svelte';
	import SwipeRow from '#lib/components/SwipeRow.svelte';
	import { deviceExercises } from '#lib/device-store.js';
	import type { Exercise, ExerciseLibrary } from './exercises.js';
	import { ACTION_ICONS, itemAction } from './item-action.js';
	import { muscleName } from './muscles.js';
	import { takeReturning } from './row-motion.js';

	let {
		exercise,
		dim = false,
		muscle = true,
		onopen
	}: {
		exercise: Exercise;
		dim?: boolean;
		muscle?: boolean;
		onopen?: (exercise: Exercise) => void;
	} = $props();

	let library = $state<ExerciseLibrary>();
	onMount(async () => {
		library = await deviceExercises();
	});

	const action = $derived(library && itemAction(library, exercise));

	let box = $state<HTMLElement>();

	let removing = false;

	function keepFocus(remove: () => Promise<boolean>): () => Promise<boolean> {
		const removeAndCollapse = async () => {
			removing = true;
			const removed = await remove();
			removing = removed;
			return removed;
		};
		return () => {
			const item = box?.closest<HTMLElement>('.exrow');
			return item ? keepFocusNear(item, '.exrow', removeAndCollapse) : removeAndCollapse();
		};
	}

	let height = $state(0);
	const tall = $derived(height >= 88);

	function open(event: MouseEvent & { currentTarget: HTMLAnchorElement }) {
		noteRowsNear(event.currentTarget, '.exrow');
		if (!onopen || event.defaultPrevented || event.button !== 0) return;
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		onopen(exercise);
	}
</script>

{#snippet line()}
	<a
		class="row state-layer"
		class:dim
		class:two={muscle && !!exercise.primaryMuscle}
		draggable="false"
		href={resolve('/exercises/[id]', { id: exercise.id })}
		bind:clientHeight={height}
		onclick={open}
	>
		<span class="name">{exercise.name}</span>
		{#if muscle && exercise.primaryMuscle}
			<span class="support">{muscleName(exercise.primaryMuscle)}</span>
		{/if}
	</a>
{/snippet}

<div
	class="row-item"
	in:collapse={{ when: () => takeReturning(exercise.id) }}
	out:collapse={{ when: () => removing }}
>
	{#if action}
		<SwipeRow
			class="exrow"
			label={action.label}
			name={exercise.name}
			icon={ACTION_ICONS[action.kind]}
			danger={action.danger}
			run={keepFocus(action.run)}
		>
			<div class="with-menu" class:tall bind:this={box} {@attach listKeys('.exrow')}>
				{@render line()}
				<OverflowMenu
					name={`row-menu:${exercise.id}`}
					label={`More actions for ${exercise.name}`}
					items={[{ label: action.label, danger: action.danger, run: keepFocus(action.run) }]}
				/>
			</div>
		</SwipeRow>
	{:else}
		<div class="exrow plain" {@attach listKeys('.exrow')}>{@render line()}</div>
	{/if}
</div>

<style>
	:global(.exrow) {
		margin-inline: calc(-1 * var(--page-margin));
	}
	.plain {
		padding-right: var(--page-margin);
		background: var(--surface);
	}
	.with-menu {
		display: flex;
		align-items: center;
		padding-right: calc(var(--page-margin) - 12px);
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
		min-height: 56px;
		padding: 12px 0 12px var(--page-margin);
		text-align: left;
		text-decoration: none;
		color: inherit;
	}
	.row.two {
		min-height: 72px;
	}
	:global(.row-item + .row-item) {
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
