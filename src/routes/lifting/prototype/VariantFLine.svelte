<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { CHECK_ICON } from '#lib/components/icons.js';
	import {
		exerciseOf,
		keyOf,
		labelOf,
		rangeText,
		setCount,
		type Logged,
		type Slot
	} from './state.svelte.js';

	let {
		slot,
		name,
		just,
		onclick
	}: {
		slot: Slot;
		name: string;
		just: string | undefined;
		onclick: (event: MouseEvent) => void;
	} = $props();

	const count = $derived(setCount(slot));
	const done = $derived(slot.logged.filter((set) => set !== undefined));
	const fresh = $derived(slot.logged.some((set, index) => set && keyOf(slot, index) === just));

	const weightText = (set: Logged) => (set.weight === undefined ? 'BW' : `${set.weight} kg`);

	const summary = $derived.by(() => {
		if (!done.length)
			return `${count} × ${rangeText(slot.rx, exerciseOf(slot.rx.exerciseId).timed)}`;
		const runs: { weight: string; reps: number[]; unit: string }[] = [];
		for (const set of done) {
			const weight = weightText(set);
			const unit = set.timed ? ' s' : '';
			const last = runs.at(-1);
			if (last?.weight === weight && last.unit === unit) last.reps.push(set.reps);
			else runs.push({ weight, reps: [set.reps], unit });
		}
		return runs.map((run) => `${run.weight} × ${run.reps.join(', ')}${run.unit}`).join(' · ');
	});

	const label = $derived(labelOf(slot));
</script>

<button class="line state-layer" class:started={done.length} {onclick}>
	<span class="name">
		{#if label}<span class="letter">{label}</span>{/if}
		{name}
	</span>
	<span class="summary" class:fresh>
		{summary}
		{#if done.length === count}
			<span class="check" role="img" aria-label="done"><Icon icon={CHECK_ICON} size={16} /></span>
		{:else if done.length}
			<span class="of">{done.length} of {count}</span>
		{/if}
	</span>
</button>

<style>
	.line {
		display: flex;
		flex-wrap: wrap;
		align-content: center;
		align-items: center;
		gap: 2px 12px;
		width: 100%;
		min-height: 56px;
		padding: 8px 16px;
		text-align: left;
		color: var(--muted);
	}
	.started .name {
		color: var(--ink);
	}
	.name {
		flex: 1 1 auto;
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.letter {
		margin-right: 4px;
		color: var(--muted);
		font-family: var(--font-num);
	}
	.summary {
		margin-left: auto;
		font: 13px var(--font-num);
		text-align: right;
	}
	.fresh {
		color: var(--accent);
		font-weight: 700;
	}
	.check,
	.of {
		margin-left: 6px;
	}
	.check {
		display: inline-flex;
		vertical-align: middle;
	}
</style>
