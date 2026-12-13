<!-- PROTOTYPE. One Exercise in a list: name, and its primary Muscle on the right. -->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { lib, type Exercise } from './data.svelte.js';

	let {
		exercise,
		onpick,
		dim = false,
		note
	}: {
		exercise: Exercise;
		onpick?: (e: Exercise) => void;
		dim?: boolean;
		note?: string;
	} = $props();
</script>

{#snippet body()}
	<span class="name">{exercise.name}</span>
	<span class="side">
		{#if exercise.timed}<span class="tag">TIMED</span>{/if}
		{#if exercise.archived}<span class="tag">ARCHIVED</span>{/if}
		{note ?? exercise.primary ?? '—'}
	</span>
{/snippet}

{#if onpick}
	<button
		class="row"
		class:dim
		class:hl={lib.highlight === exercise.id}
		onclick={() => onpick(exercise)}
	>
		{@render body()}
	</button>
{:else}
	<a
		class="row"
		class:dim
		class:hl={lib.highlight === exercise.id}
		href={resolve('/exercises/[id]', { id: exercise.id })}
	>
		{@render body()}
	</a>
{/if}

<style>
	.row {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 12px;
		width: 100%;
		padding: 13px 0;
		border-bottom: 1px solid var(--line);
		text-align: left;
		text-decoration: none;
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
	.hl {
		box-shadow: inset 3px 0 0 var(--accent);
		padding-left: 10px;
	}
</style>
