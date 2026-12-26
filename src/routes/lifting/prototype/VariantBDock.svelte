<script lang="ts">
	import TextButton from '#lib/components/TextButton.svelte';
	import {
		app,
		cancelEdit,
		draftOf,
		errorOf,
		exerciseOf,
		keyOf,
		lastTime,
		setLabel,
		type,
		type Group,
		type SetRef
	} from './state.svelte.js';

	let {
		group,
		current,
		after,
		height = $bindable(0),
		onlog,
		onclear,
		onnext,
		onfinish
	}: {
		group: Group;
		current?: SetRef;
		after?: Group;
		height?: number;
		onlog: (event: MouseEvent) => void;
		onclear: () => void;
		onnext: () => void;
		onfinish: () => void;
	} = $props();

	let weight = $state<HTMLInputElement>();
	let reps = $state<HTMLInputElement>();
	let root = $state<HTMLElement>();

	export function typing() {
		const active = document.activeElement;
		return active instanceof HTMLInputElement && !!root?.contains(active);
	}

	export function focus(field: 'weight' | 'reps') {
		const input = field === 'weight' ? weight : reps;
		input?.focus();
		input?.select();
	}

	function keepKeyboard(event: MouseEvent) {
		event.preventDefault();
	}
</script>

<div class="dock" bind:this={root} bind:offsetHeight={height}>
	{#if current}
		{@const { slot, index } = current}
		{@const logged = slot.logged[index]}
		{@const exercise = exerciseOf(logged?.exerciseId ?? slot.rx.exerciseId)}
		{@const timed = logged?.timed ?? exercise.timed}
		{@const editing = app.editing === keyOf(slot, index)}
		{@const draft = draftOf(slot, index)}
		{@const error = errorOf(slot, index, timed)}
		{@const last = lastTime(slot)}
		<div class="which">
			<p>
				<span class="set">Set {setLabel(group, current)}</span>
				<span class="name">{exercise.name}</span>
			</p>
		</div>
		<div class="last">
			<p>
				<span class="label">Last time</span>
				<span class="num">{last?.text ?? '—'}</span>
				{#if last?.label}<span class="from">{last.label}</span>{/if}
			</p>
			{#if last?.note}<p class="said">“{last.note}”</p>{/if}
		</div>
		<div class="fields">
			<label class="box" class:invalid={error?.field === 'weight'}>
				<span class="label">Weight</span>
				<span class="entry">
					<input
						bind:this={weight}
						aria-invalid={error?.field === 'weight'}
						inputmode="decimal"
						enterkeyhint="next"
						autocomplete="off"
						placeholder="BW"
						aria-label="Weight in kg"
						value={draft.weight}
						oninput={(event) => {
							type(slot, index, 'weight', event.currentTarget.value);
							event.currentTarget.value = draftOf(slot, index).weight;
						}}
						onfocus={(event) => event.currentTarget.select()}
						onkeydown={(event) => event.key === 'Enter' && reps?.focus()}
					/>
					<span class="unit" aria-hidden="true">kg</span>
				</span>
			</label>
			<label class="box" class:invalid={error?.field === 'reps'}>
				<span class="label">{timed ? 'Seconds' : 'Reps'}</span>
				<span class="entry">
					<input
						bind:this={reps}
						inputmode="numeric"
						enterkeyhint="done"
						autocomplete="off"
						placeholder="–"
						aria-label={timed ? 'Seconds' : 'Reps'}
						aria-invalid={error?.field === 'reps'}
						value={draft.reps}
						oninput={(event) => {
							type(slot, index, 'reps', event.currentTarget.value);
							event.currentTarget.value = draftOf(slot, index).reps;
						}}
						onfocus={(event) => event.currentTarget.select()}
						onkeydown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
					/>
					<span class="unit" aria-hidden="true">{timed ? 's' : 'reps'}</span>
				</span>
			</label>
		</div>
		<div class="support">
			{#if error}<p class={error.field} role="alert">{error.text}</p>{/if}
		</div>
		<div class="actions">
			{#if editing}
				<TextButton onclick={onclear}>Clear Set</TextButton>
				<TextButton onclick={cancelEdit}>Cancel</TextButton>
			{/if}
			<button class="main state-layer" onmousedown={keepKeyboard} onclick={onlog}>
				{editing ? 'Save' : 'Log'}
			</button>
		</div>
	{:else if after}
		<button class="main state-layer" onclick={onnext}>
			<span class="next">
				Next · {after.slots.map((slot) => exerciseOf(slot.rx.exerciseId).name).join(' + ')}
			</span>
		</button>
	{:else}
		<button class="main state-layer" onclick={onfinish}>Finish</button>
		<p class="all">All Sets logged</p>
	{/if}
</div>

<style>
	.dock {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 4;
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 12px var(--page-margin) calc(12px + var(--safe-bottom));
		background: var(--bg);
		border-top: 1px solid var(--line);
	}
	p {
		margin: 0;
	}
	.which p {
		display: flex;
		gap: 8px;
		font-size: 14px;
	}
	.set {
		flex: none;
		font: 700 14px var(--font-num);
		color: var(--accent);
	}
	.name,
	.next {
		min-width: 0;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.last {
		font-size: 13px;
		color: var(--muted);
	}
	.num {
		margin: 0 4px;
		font: 600 18px var(--font-num);
		color: var(--ink);
	}
	.said {
		font-style: italic;
		overflow-wrap: anywhere;
	}
	.fields {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
	}
	.box {
		display: flex;
		flex-direction: column;
		min-width: 0;
		padding: 8px 12px;
		background: var(--surface);
		border: 1px solid var(--muted);
		border-radius: var(--radius);
	}
	.box:focus-within {
		border-color: var(--accent);
		box-shadow: inset 0 0 0 1px var(--accent);
	}
	.box.invalid,
	.box.invalid .label {
		border-color: var(--danger);
		color: var(--danger);
	}
	.box.invalid:focus-within {
		border-color: var(--danger);
		box-shadow: inset 0 0 0 1px var(--danger);
	}
	.box .label {
		white-space: nowrap;
		font-size: 11px;
	}
	.entry {
		display: flex;
		align-items: baseline;
		gap: 4px;
	}
	.unit {
		font: 14px var(--font-num);
		color: var(--muted);
	}
	input {
		flex: 1;
		width: 100%;
		min-width: 0;
		height: 64px;
		padding: 0;
		background: none;
		border: 0;
		outline: none;
		color: var(--ink);
		text-align: center;
		font: 700 48px var(--font-num);
	}
	input::placeholder {
		color: var(--muted);
	}
	.support {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
		min-height: 18px;
		margin-top: -4px;
		font-size: 13px;
		color: var(--danger);
	}
	.support .reps {
		grid-column: 2;
	}
	.all {
		display: grid;
		place-items: center;
		height: 64px;
		color: var(--muted);
	}
	.actions {
		display: flex;
		gap: 8px;
	}
	.main {
		display: flex;
		align-items: center;
		justify-content: center;
		min-width: 0;
		width: 100%;
		height: 64px;
		flex-shrink: 0;
		padding: 0 16px;
		border-radius: var(--radius);
		background: var(--accent);
		color: var(--accent-ink);
		font-size: 18px;
		font-weight: 700;
	}
	.main:active {
		background: linear-gradient(var(--state-pressed), var(--state-pressed)), var(--accent);
	}
	.actions .main {
		flex: 1;
		width: auto;
	}
	@media (max-height: 600px) {
		.dock {
			gap: 6px;
			padding-top: 8px;
			padding-bottom: 8px;
		}
		.box {
			padding: 4px 12px;
		}
		input {
			height: 44px;
			font-size: 32px;
		}
		.main,
		.all {
			height: 48px;
		}
		.said {
			overflow: hidden;
			white-space: nowrap;
			text-overflow: ellipsis;
		}
	}
</style>
