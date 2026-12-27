<script lang="ts" module>
	import { SvelteMap } from 'svelte/reactivity';
	import type { Slot } from './state.svelte.js';

	const bodyweight = new SvelteMap<Slot, string>();
</script>

<script lang="ts">
	import { flushSync, onMount } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { EDIT_ICON } from '#lib/exercises/item-action.js';
	import { screenMoved, trackKeyboard } from './tap.js';
	import { draftOf, errorOf, exerciseOf, lastTime, numbersOf, type } from './state.svelte.js';

	let {
		slot,
		index,
		holding,
		rows,
		onreps,
		onother
	}: {
		slot: Slot;
		index: number;
		holding: boolean;
		rows?: number;
		onreps: (index: number, reps: number, event: MouseEvent) => void;
		onother: (index: number, event: MouseEvent) => void;
	} = $props();

	const exercise = $derived(exerciseOf(slot.rx.exerciseId));
	const weight = $derived(draftOf(slot, index).weight);
	const known = $derived(
		!!weight ||
			bodyweight.get(slot) === exercise.id ||
			slot.logged.some((set) => set?.exerciseId === exercise.id) ||
			!!lastTime(slot)
	);
	const error = $derived(errorOf(slot, index, exercise.timed));

	let typing = $state(false);
	let input = $state<HTMLInputElement>();

	onMount(trackKeyboard);

	function edit() {
		typing = true;
		flushSync();
		input?.focus({ preventScroll: true });
		input?.select();
	}

	function write(event: Event & { currentTarget: HTMLInputElement }) {
		type(slot, index, 'weight', event.currentTarget.value);
		event.currentTarget.value = draftOf(slot, index).weight;
	}

	const numbers = $derived(numbersOf(slot.rx, exercise.timed));
	const columns = $derived(rows ? 6 : 4);
	const unit = $derived(exercise.timed ? 'seconds' : 'reps');
</script>

<div class="entry" class:docked={rows}>
	{#if typing}
		<label class="weight typing">
			<span class="caption">Weight</span>
			<input
				bind:this={input}
				aria-label="Weight in kg"
				aria-invalid={!!error?.weight}
				inputmode="decimal"
				enterkeyhint="done"
				autocomplete="off"
				placeholder="BW"
				value={weight}
				oninput={write}
				onblur={() => (typing = false)}
				onkeydown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
			/>
			<span class="kg">kg</span>
		</label>
	{:else if known}
		<button
			class="weight filled state-layer"
			aria-label="Weight: {weight ? `${weight} kg` : 'bodyweight'}. Change"
			onclick={edit}
		>
			<span class="caption" aria-hidden="true">Weight</span>
			{#if weight}
				<span class="big">{weight}</span><span class="kg">kg</span>
			{:else}
				<span class="big">BW</span>
			{/if}
			<Icon icon={EDIT_ICON} size={20} />
		</button>
	{:else}
		<div class="ask">
			<button class="choice first filled state-layer" onclick={edit}>Enter weight</button>
			<button
				class="choice state-layer"
				onclick={() => {
					screenMoved();
					bodyweight.set(slot, exercise.id);
				}}
			>
				Bodyweight
			</button>
		</div>
	{/if}
	<p class="warn" role="alert">{error?.weight ?? ''}</p>
	<div
		class="numbers"
		class:off={holding}
		style:--columns={columns}
		style:min-height={rows ? `${rows * 64 - 8}px` : undefined}
	>
		{#each numbers as number (number)}
			<button
				class="number state-layer"
				class:inside={number >= slot.rx.from && number <= slot.rx.to}
				class:filled={number >= slot.rx.from && number <= slot.rx.to}
				aria-label="Log {number} {unit}, {exercise.name} Set {index + 1}"
				disabled={!known}
				onclick={(event) => onreps(index, number, event)}
			>
				{number}{#if exercise.timed}<small>s</small>{/if}
			</button>
		{/each}
		<button
			class="number other state-layer"
			style:grid-column="span {columns - (numbers.length % columns)}"
			onclick={(event) => onother(index, event)}
		>
			Other
		</button>
	</div>
</div>

<style>
	.entry {
		margin-top: 16px;
		scroll-margin: 96px 0 16px;
	}
	.weight,
	.ask {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		width: 100%;
		height: 72px;
		border-radius: 12px;
	}
	.weight {
		border: 2px solid transparent;
		background: var(--raised);
	}
	.typing {
		border-color: var(--accent);
	}
	.big,
	input {
		font: 700 40px var(--font-num);
		letter-spacing: -0.03em;
	}
	input {
		width: 4.5em;
		min-width: 0;
		border: 0;
		outline: none;
		background: none;
		color: var(--ink);
		text-align: center;
	}
	input::placeholder {
		color: var(--muted);
	}
	.kg {
		color: var(--muted);
		font-family: var(--font-num);
	}
	.weight :global(svg) {
		margin-left: 4px;
		color: var(--muted);
	}
	.caption {
		position: absolute;
		top: 8px;
		left: 12px;
		font-size: 13px;
		color: var(--muted);
	}
	.choice {
		flex: 1;
		height: 100%;
		border-radius: 12px;
		box-shadow: inset 0 0 0 1px var(--muted);
		font-weight: 700;
	}
	.choice.first {
		background: var(--accent);
		box-shadow: none;
		color: var(--accent-ink);
	}
	.warn {
		min-height: 20px;
		margin: 0;
		font-size: 14px;
		line-height: 20px;
		color: var(--danger);
	}
	.numbers {
		display: grid;
		grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
		grid-auto-rows: 56px;
		align-content: start;
		gap: 8px;
		touch-action: manipulation;
	}
	.numbers.off .number,
	.number:disabled {
		opacity: 0.35;
	}
	.number {
		min-height: 56px;
		border-radius: 12px;
		box-shadow: inset 0 0 0 1px var(--line);
		color: var(--muted);
		font: 600 22px var(--font-num);
		user-select: none;
	}
	.number.inside {
		background: var(--raised);
		box-shadow: inset 0 -4px 0 var(--accent);
		color: var(--ink);
		font-weight: 700;
	}
	.docked {
		margin: 0;
	}
	@media (max-height: 600px) {
		.docked .weight,
		.docked .ask {
			height: 56px;
		}
		.docked .big,
		.docked input {
			font-size: 28px;
		}
	}
	small {
		margin-left: 2px;
		font-size: 13px;
		font-weight: 400;
	}
	.other {
		font: 700 16px var(--font-ui);
		color: var(--ink);
	}
</style>
