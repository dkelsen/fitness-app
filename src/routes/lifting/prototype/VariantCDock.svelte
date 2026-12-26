<script lang="ts">
	import { flushSync } from 'svelte';
	import { shield } from './tap.js';
	import {
		app,
		cancelEdit,
		clearSet,
		draftOf,
		errorOf,
		exerciseOf,
		lastTime,
		logSet,
		needsWeight,
		nextSet,
		setCount,
		setLabel,
		type,
		type Group,
		type Slot
	} from './state.svelte.js';

	let {
		group,
		letter,
		slot,
		index,
		room = $bindable(0),
		onlogged,
		onclear,
		oncancel
	}: {
		group: Group;
		letter?: string;
		slot: Slot;
		index: number;
		room?: number;
		onlogged: () => void;
		onclear: () => void;
		oncancel: () => void;
	} = $props();

	let root = $state<HTMLElement>();
	let weightInput = $state<HTMLInputElement>();
	let repsInput = $state<HTMLInputElement>();
	let size = $state(0);
	let keyboard = $state(0);

	const logged = $derived(slot.logged[index]);
	const exercise = $derived(exerciseOf(logged?.exerciseId ?? slot.rx.exerciseId));
	const timed = $derived(logged?.timed ?? exercise.timed);
	const editing = $derived(!!app.editing);
	const error = $derived(errorOf(slot, index, timed));
	const draft = $derived(draftOf(slot, index));
	const last = $derived(exercise.id === slot.rx.exerciseId ? lastTime(slot) : undefined);
	const label = $derived(setLabel(group, { slot, index }));
	const unit = $derived(timed ? 'Seconds' : 'Reps');

	$effect(() => {
		room = size + keyboard;
		return () => (room = 0);
	});

	$effect(() => {
		const viewport = window.visualViewport;
		if (!viewport) return;
		const measure = () => {
			const covered = window.innerHeight - viewport.height - viewport.offsetTop;
			keyboard = viewport.scale > 1.01 ? 0 : Math.max(0, Math.round(covered));
		};
		measure();
		viewport.addEventListener('resize', measure);
		viewport.addEventListener('scroll', measure);
		return () => {
			viewport.removeEventListener('resize', measure);
			viewport.removeEventListener('scroll', measure);
		};
	});

	const typing = () =>
		document.activeElement instanceof HTMLInputElement && !!root?.contains(document.activeElement);

	$effect(() => {
		void [slot.id, index];
		if (typing()) (document.activeElement as HTMLInputElement).select();
	});

	const keepFocus = (event: MouseEvent) => event.preventDefault();

	function log(event: MouseEvent) {
		const open = typing();
		if (!logSet(slot, index)) {
			(app.invalid!.field === 'weight' ? weightInput : repsInput)?.focus();
			return;
		}
		shield(event.currentTarget);
		onlogged();
		if (!open) return;
		const next = nextSet();
		if (!next) {
			(document.activeElement as HTMLElement).blur();
			return;
		}
		flushSync();
		const field = needsWeight(next) ? weightInput : repsInput;
		field?.focus();
		field?.select();
	}

	function enter(field: 'weight' | 'reps', event: Event & { currentTarget: HTMLInputElement }) {
		type(slot, index, field, event.currentTarget.value);
		event.currentTarget.value = draftOf(slot, index)[field];
	}
</script>

<div
	class="dock"
	role="group"
	aria-label="Current Set"
	bind:this={root}
	bind:offsetHeight={size}
	style:bottom="{keyboard}px"
>
	<div class="title">
		<h2>
			{#if letter}<span class="letter">{letter}</span>{/if}
			{exercise.name}
		</h2>
		{#if editing}
			<button
				class="small state-layer"
				onmousedown={keepFocus}
				onclick={() => {
					onclear();
					clearSet(slot, index);
				}}
			>
				Clear Set
			</button>
			<button
				class="small state-layer"
				onmousedown={keepFocus}
				onclick={() => {
					cancelEdit();
					oncancel();
				}}
			>
				Cancel
			</button>
		{/if}
	</div>
	<p class="meta">
		<strong>Set {label} of {setCount(slot)}</strong>
	</p>
	{#if last}
		<div class="last">
			<p>
				<span class="label">Last time</span>
				<span class="num">{last.text}</span>
				{#if last.label}<span>{last.label}</span>{/if}
			</p>
			{#if last.note}<p class="said">“{last.note}”</p>{/if}
		</div>
	{/if}
	<div class="fields">
		<label class="box" class:invalid={error?.field === 'weight'}>
			<span class="name">Weight · kg</span>
			<input
				bind:this={weightInput}
				inputmode="decimal"
				enterkeyhint="next"
				autocomplete="off"
				placeholder="BW"
				aria-invalid={error?.field === 'weight'}
				value={draft.weight}
				oninput={(event) => enter('weight', event)}
				onfocus={(event) => event.currentTarget.select()}
				onkeydown={(event) => event.key === 'Enter' && repsInput?.focus()}
			/>
		</label>
		<label class="box" class:invalid={error?.field === 'reps'}>
			<span class="name">{unit}</span>
			<input
				bind:this={repsInput}
				inputmode="numeric"
				enterkeyhint="done"
				autocomplete="off"
				aria-invalid={error?.field === 'reps'}
				value={draft.reps}
				oninput={(event) => enter('reps', event)}
				onfocus={(event) => event.currentTarget.select()}
				onkeydown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
			/>
		</label>
		<button class="log state-layer" onmousedown={keepFocus} onclick={log}>
			{editing ? 'Save' : 'Log'}
		</button>
	</div>
	<div class="support">
		{#if error}<p class={error.field} role="alert">{error.text}</p>{/if}
	</div>
</div>

<style>
	.dock {
		position: fixed;
		left: var(--safe-left);
		right: var(--safe-right);
		z-index: 4;
		padding: 8px var(--page-margin) calc(4px + var(--safe-bottom));
		background: var(--surface);
		border-top: 1px solid var(--line);
	}
	.title {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.letter {
		color: var(--accent);
	}
	h2 {
		flex: 1;
		min-width: 0;
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
		margin: 0;
		font-size: 17px;
		font-weight: 700;
		line-height: 1.3;
		overflow-wrap: anywhere;
	}
	.small {
		flex: none;
		margin: -8px 0 -18px;
		min-height: 48px;
		padding: 0 8px;
		border-radius: var(--radius);
		color: var(--accent);
		font-size: 14px;
		font-weight: 700;
	}
	p {
		margin: 0;
		font-size: 14px;
		color: var(--muted);
		overflow-wrap: anywhere;
	}
	.meta strong {
		color: var(--accent);
		font-family: var(--font-num);
	}
	.last {
		max-height: 60px;
		overflow-y: auto;
		margin-top: 4px;
	}
	.num {
		color: var(--ink);
		font-family: var(--font-num);
	}
	.said {
		font-style: italic;
	}
	.fields {
		display: grid;
		grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr) 88px;
		gap: 8px;
		margin-top: 8px;
	}
	.box {
		display: flex;
		flex-direction: column;
		height: 68px;
		padding: 4px 8px;
		background: var(--bg);
		border: 1px solid var(--muted);
		border-radius: var(--radius);
	}
	.box:focus-within {
		border-color: var(--accent);
		box-shadow: inset 0 0 0 1px var(--accent);
	}
	.box.invalid,
	.box.invalid:focus-within {
		border-color: var(--danger);
	}
	.box.invalid:focus-within {
		box-shadow: inset 0 0 0 1px var(--danger);
	}
	.support {
		display: grid;
		grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr) 88px;
		gap: 8px;
		min-height: 20px;
	}
	.support p {
		font-size: 13px;
		text-align: center;
		color: var(--danger);
	}
	.support .reps {
		grid-column: 2;
	}
	.name {
		font: 11px var(--font-num);
		color: var(--muted);
		text-align: center;
	}
	input {
		flex: 1;
		width: 100%;
		min-width: 0;
		padding: 0;
		background: none;
		border: 0;
		outline: none;
		color: var(--ink);
		text-align: center;
		font: 600 32px var(--font-num);
	}
	input::placeholder {
		color: var(--muted);
	}
	.log {
		height: 68px;
		border-radius: var(--radius);
		background: var(--accent);
		color: var(--accent-ink);
		font-size: 20px;
		font-weight: 700;
	}
</style>
