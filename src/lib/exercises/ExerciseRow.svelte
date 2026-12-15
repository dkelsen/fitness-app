<!--
	One Exercise in a list: its name, and on the right a TIMED tag and its primary Muscle.
	Under a Muscle heading, pass `muscle={false}`: the heading already names it.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Exercise } from './exercises.js';
	import { muscleName } from './muscles.js';

	let {
		exercise,
		dim = false,
		muscle = true
	}: { exercise: Exercise; dim?: boolean; muscle?: boolean } = $props();
</script>

<a class="row exrow" class:dim href={resolve('/exercises/[id]', { id: exercise.id })}>
	<span class="name">{exercise.name}</span>
	<span class="side">
		{#if exercise.timed}<span class="tag">TIMED</span>{/if}
		{#if muscle}{exercise.primaryMuscle ? muscleName(exercise.primaryMuscle) : '—'}{/if}
	</span>
</a>

<style>
	.row {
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
		color: var(--dim);
		margin-right: 6px;
	}
	.dim .name {
		color: var(--muted);
	}
</style>
