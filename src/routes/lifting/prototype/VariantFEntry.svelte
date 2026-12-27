<script lang="ts" module>
	import { SvelteMap } from 'svelte/reactivity';
	import type { Slot } from './state.svelte.js';

	const bodyweight = new SvelteMap<Slot, string>();
</script>

<script lang="ts">
	import { flushSync } from 'svelte';
	import { draftOf, errorOf, exerciseOf, lastTime, type } from './state.svelte.js';

	let {
		slot,
		index,
		holding,
		onreps,
		onother
	}: {
		slot: Slot;
		index: number;
		holding: boolean;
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

	const numbers = $derived.by(() => {
		const { from, to } = slot.rx;
		const step = !exercise.timed ? 1 : to <= 90 ? 5 : 15;
		const first = Math.max(step, from - step);
		const length = Math.floor((to + 2 * step - first) / step) + 1;
		return Array.from({ length }, (_, at) => first + at * step);
	});
	const unit = $derived(exercise.timed ? 'seconds' : 'reps');
</script>

<div class="entry">
	{#if typing}
		<label class="weight typing">
			<input
				bind:this={input}
				aria-label="Weight in kg"
				aria-invalid={error?.field === 'weight'}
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
			class="weight state-layer"
			aria-label="Weight: {weight ? `${weight} kg` : 'bodyweight'}. Change"
			onclick={edit}
		>
			{#if weight}
				<span class="big">{weight}</span><span class="kg">kg</span>
			{:else}
				<span class="big">BW</span>
			{/if}
			<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
				<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" />
			</svg>
		</button>
	{:else}
		<div class="ask">
			<button class="choice first state-layer" onclick={edit}>Enter weight</button>
			<button class="choice state-layer" onclick={() => bodyweight.set(slot, exercise.id)}>
				Bodyweight
			</button>
		</div>
	{/if}
	{#if error}<p class="warn" role="alert">{error.text}</p>{/if}
	<div class="numbers" class:off={holding}>
		{#each numbers as number (number)}
			<button
				class="number state-layer"
				class:inside={number >= slot.rx.from && number <= slot.rx.to}
				aria-label="Log {number} {unit}"
				disabled={!known}
				onclick={(event) => onreps(index, number, event)}
			>
				{number}{#if exercise.timed}<small>s</small>{/if}
			</button>
		{/each}
		<button
			class="number other state-layer"
			style:grid-column="span {4 - (numbers.length % 4)}"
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
	svg {
		margin-left: 4px;
		fill: none;
		stroke: var(--muted);
		stroke-width: 2;
		stroke-linejoin: round;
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
		margin: 6px 0 0;
		font-size: 14px;
		color: var(--danger);
	}
	.numbers {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 8px;
		margin-top: 12px;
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
