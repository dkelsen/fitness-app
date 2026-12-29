<script lang="ts" generics="Box extends SetBox">
	import { boxName, type SetBox } from './training.js';

	let {
		exercise,
		boxes,
		onopen
	}: {
		exercise: string;
		boxes: Box[];
		onopen?: (box: Box) => void;
	} = $props();

	const label = $derived(`Sets of ${exercise}`);
</script>

{#snippet text(box: Box)}
	{@const [weight, count] = box.text.split(' × ')}
	<span>
		{#if count}
			<span class="part">{weight} ×</span> <span class="part">{count}</span>
		{:else}
			{weight}
		{/if}
	</span>
{/snippet}

{#if onopen}
	<div class="boxes" role="group" aria-label={label}>
		{#each boxes as box (box.number)}
			<button
				class="box state-layer"
				class:logged={box.logged}
				aria-label={boxName(box)}
				onclick={() => onopen(box)}
			>
				{@render text(box)}
			</button>
		{/each}
	</div>
{:else}
	<ul class="boxes" aria-label={label}>
		{#each boxes as box (box.number)}
			<li class="box" class:logged={box.logged} aria-label={boxName(box)}>{@render text(box)}</li>
		{/each}
	</ul>
{/if}

<style>
	.boxes {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.box {
		display: grid;
		place-items: center;
		min-width: 0;
		min-height: 48px;
		padding: 4px 2px;
		border-radius: var(--radius);
		background-color: var(--bg);
		font: 13px/1.3 var(--font-num);
		text-align: center;
		color: var(--muted);
	}
	.part {
		display: inline-block;
		max-width: 100%;
	}
	button.box:active {
		color: var(--ink);
		background-image: linear-gradient(var(--state-pressed), var(--state-pressed));
	}
	.box.logged {
		background-color: var(--line);
		font-weight: 700;
		color: var(--ink);
	}
</style>
