<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import Sheet from '#lib/components/Sheet.svelte';
	import { closeSheet } from '#lib/navigation/navigation.js';
	import { shield } from './tap.js';
	import {
		app,
		clearSet,
		draftOf,
		errorOf,
		exerciseOf,
		lastTime,
		logSet,
		rangeText,
		setCount,
		type,
		type Slot
	} from './state.svelte.js';

	let { slot, index, id }: { slot: Slot; index: number; id: number } = $props();

	const shown = untrack(() => {
		const logged = slot.logged[index];
		const exercise = exerciseOf(logged?.exerciseId ?? slot.rx.exerciseId);
		const planned = exercise.id === slot.rx.exerciseId;
		return {
			logged: !!logged,
			name: exercise.name,
			timed: logged?.timed ?? exercise.timed,
			position: `Set ${index + 1} of ${setCount(slot)}`,
			range: planned ? `${rangeText(slot.rx, exercise.timed)}${exercise.timed ? '' : ' reps'}` : '',
			last: planned ? lastTime(slot) : undefined
		};
	});
	let { weight, reps } = $state(untrack(() => draftOf(slot, index)));
	let done = false;
	let box = $state<HTMLElement>();

	const error = $derived(done ? undefined : errorOf(slot, index, shown.timed));
	const unit = shown.timed ? 'Seconds' : 'Reps';

	const field = (name: 'weight' | 'reps') =>
		box?.querySelector<HTMLInputElement>(`[data-entry="${id}-${name}"]`);

	function input(name: 'weight' | 'reps', event: Event & { currentTarget: HTMLInputElement }) {
		type(slot, index, name, event.currentTarget.value);
		const clean = draftOf(slot, index)[name];
		if (name === 'weight') weight = clean;
		else reps = clean;
		event.currentTarget.value = clean;
	}

	function log(button: EventTarget | null) {
		if (done) return;
		if (!logSet(slot, index)) {
			field(app.invalid!.field)?.focus();
			return;
		}
		done = true;
		if (button) shield(button);
		void closeSheet();
	}

	async function clear() {
		if (done) return;
		done = true;
		await closeSheet();
		clearSet(slot, index);
	}

	onMount(() => {
		const viewport = window.visualViewport;
		const root = document.documentElement;
		const measure = () => {
			const covered = innerHeight - viewport!.height - viewport!.offsetTop;
			root.style.setProperty('--keyboard', `${Math.max(0, covered)}px`);
		};
		measure();
		viewport?.addEventListener('resize', measure);
		viewport?.addEventListener('scroll', measure);
		return () => {
			viewport?.removeEventListener('resize', measure);
			viewport?.removeEventListener('scroll', measure);
		};
	});
</script>

<Sheet name="lifting:set" label="{shown.name}, {shown.position}">
	<div class="set-entry" bind:this={box}>
		<h2>{shown.name}</h2>
		<p class="where">{shown.position}{shown.range ? ` · ${shown.range}` : ''}</p>
		{#if shown.last}
			<p class="last">Last time <span>{shown.last.text}</span></p>
		{/if}
		<div class="fields">
			<label class:invalid={error?.field === 'weight'}>
				<span class="caption">Weight</span>
				<span class="box">
					<input
						data-entry="{id}-weight"
						inputmode="decimal"
						enterkeyhint="next"
						autocomplete="off"
						placeholder="BW"
						aria-invalid={error?.field === 'weight'}
						value={weight}
						oninput={(event) => input('weight', event)}
						onfocus={(event) => event.currentTarget.select()}
						onkeydown={(event) => {
							if (event.key !== 'Enter') return;
							event.preventDefault();
							field('reps')?.focus();
						}}
					/>
					<span class="unit" aria-hidden="true">kg</span>
				</span>
			</label>
			<label class:invalid={error?.field === 'reps'}>
				<span class="caption">{unit}</span>
				<span class="box">
					<input
						data-entry="{id}-reps"
						inputmode="decimal"
						enterkeyhint="done"
						autocomplete="off"
						aria-invalid={error?.field === 'reps'}
						value={reps}
						oninput={(event) => input('reps', event)}
						onfocus={(event) => event.currentTarget.select()}
						onkeydown={(event) => {
							if (event.key !== 'Enter') return;
							event.preventDefault();
							log(null);
						}}
					/>
					{#if shown.timed}<span class="unit" aria-hidden="true">s</span>{/if}
				</span>
			</label>
		</div>
		<p class="warn" role="alert">{error?.text ?? ''}</p>
		<div class="actions">
			{#if shown.logged}
				<button type="button" class="clear state-layer" onclick={() => void clear()}>
					Clear Set
				</button>
			{/if}
			<button
				type="button"
				class="log state-layer"
				onmousedown={(event) => event.preventDefault()}
				onclick={(event) => log(event.currentTarget)}
			>
				{shown.logged ? 'Save' : 'Log'}
			</button>
		</div>
	</div>
</Sheet>

<style>
	:global(html .sheet:has(.set-entry)) {
		bottom: var(--keyboard, 0px);
		max-height: calc(100dvh - var(--keyboard, 0px) - 16px) !important;
		padding-bottom: calc(16px + var(--safe-bottom));
	}
	:global(html .sheet:has(.set-entry) .content) {
		touch-action: pan-y;
	}
	h2 {
		margin: 0;
		font-size: 20px;
		line-height: 1.25;
		overflow-wrap: anywhere;
	}
	p {
		margin: 4px 0 0;
		color: var(--muted);
	}
	.last span {
		font-family: var(--font-num);
		color: var(--ink);
	}
	.fields {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
		margin-top: 16px;
	}
	.caption {
		display: block;
		margin-bottom: 6px;
		font-size: 14px;
		color: var(--muted);
	}
	.box {
		display: flex;
		align-items: center;
		gap: 4px;
		height: 72px;
		padding: 0 16px;
		border-radius: 12px;
		background: var(--surface);
		border: 2px solid transparent;
	}
	.box:focus-within {
		border-color: var(--accent);
	}
	.invalid .box {
		border-color: var(--danger);
	}
	input {
		width: 100%;
		min-width: 0;
		height: 100%;
		border: 0;
		outline: none;
		background: none;
		color: var(--ink);
		font: 700 30px var(--font-num);
	}
	input::placeholder {
		color: var(--muted);
	}
	.unit {
		font: 14px var(--font-num);
		color: var(--muted);
	}
	.warn {
		min-height: 20px;
		font-size: 14px;
		color: var(--danger);
	}
	.actions {
		display: flex;
		gap: 12px;
		margin-top: 4px;
	}
	.log,
	.clear {
		height: 56px;
		border-radius: 12px;
		font-weight: 700;
	}
	.log {
		flex: 1;
		background: var(--accent);
		color: var(--accent-ink);
	}
	.clear {
		padding: 0 20px;
		color: var(--ink);
		background: var(--surface);
	}
</style>
