<script lang="ts">
	import { flushSync, onMount, tick } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import OverflowMenu from '#lib/components/OverflowMenu.svelte';
	import TextButton from '#lib/components/TextButton.svelte';
	import { CHECK_ICON } from '#lib/components/icons.js';
	import ExerciseInfo from './ExerciseInfo.svelte';
	import { bringIntoView, shield } from './tap.js';
	import type { VariantProps } from './variant.js';
	import {
		app,
		cancelEdit,
		clearSet,
		draftOf,
		editSet,
		errorOf,
		exerciseOf,
		groups,
		keyOf,
		logSet,
		missingSets,
		needsWeight,
		nextSet,
		setLabel,
		type,
		valueText,
		type Group,
		type SetRef
	} from './state.svelte.js';

	let { menu, onfinish }: VariantProps = $props();

	const next = $derived(nextSet());
	const nextKey = $derived(next && keyOf(next.slot, next.index));
	const complete = $derived(!missingSets().length);
	let list = $state<HTMLElement>();

	const rowOf = (key: string) => list?.querySelector<HTMLElement>(`[data-set="${key}"]`);

	onMount(() => {
		void tick().then(() => nextKey && bringIntoView(rowOf(nextKey), false));
	});

	const fieldOf = (key: string, field: 'weight' | 'reps') =>
		rowOf(key)?.querySelector<HTMLInputElement>(`[data-${field}]`);

	const keepFocus = (event: MouseEvent) => event.preventDefault();

	function log({ slot, index }: SetRef, event: MouseEvent) {
		const active = document.activeElement;
		const typing = active instanceof HTMLInputElement && !!list?.contains(active);
		if (!logSet(slot, index)) {
			fieldOf(keyOf(slot, index), app.invalid!.field)?.focus();
			return;
		}
		shield(event.currentTarget);
		const after = nextSet();
		const key = after && keyOf(after.slot, after.index);
		const field = typing && key ? fieldOf(key, needsWeight(after) ? 'weight' : 'reps') : undefined;
		if (field) field.focus({ preventScroll: true });
		else if (typing) active.blur();
		flushSync();
		field?.select();
		if (key) bringIntoView(rowOf(key));
	}

	async function clear({ slot, index }: SetRef) {
		clearSet(slot, index);
		await tick();
		await tick();
		bringIntoView(rowOf(keyOf(slot, index)));
	}

	async function edit({ slot, index }: SetRef) {
		editSet(slot, index);
		await tick();
		bringIntoView(rowOf(keyOf(slot, index)));
	}

	const unitOf = (group: Group) => {
		const timed = new Set(group.slots.map((slot) => exerciseOf(slot.rx.exerciseId).timed));
		return timed.size > 1 ? 'Reps / s' : timed.has(true) ? 'Seconds' : 'Reps';
	};
</script>

<div bind:this={list}>
	{#each groups() as group (group.id)}
		<section class:superset={group.slots.length > 1}>
			{#if group.slots.length > 1}<p class="label tag">Superset</p>{/if}
			{#each group.slots as slot, at (slot.id)}
				<div class="head">
					<div class="info">
						<ExerciseInfo {slot} letter={group.slots.length > 1 ? 'AB'[at] : undefined} />
					</div>
					<OverflowMenu
						name={`row-menu:${slot.id}`}
						label="More actions for {exerciseOf(slot.rx.exerciseId).name}"
						items={menu(slot)}
					/>
				</div>
			{/each}
			<div class="set columns label" aria-hidden="true">
				<span>Set</span><span>Weight</span><span>{unitOf(group)}</span><span></span>
			</div>
			<ul>
				{#each group.sets as ref (keyOf(ref.slot, ref.index))}
					{@const key = keyOf(ref.slot, ref.index)}
					{@const logged = ref.slot.logged[ref.index]}
					{@const exercise = exerciseOf(logged?.exerciseId ?? ref.slot.rx.exerciseId)}
					{@const timed = logged?.timed ?? exercise.timed}
					{@const label = setLabel(group, ref)}
					{@const editing = app.editing === key}
					{@const error = errorOf(ref.slot, ref.index, timed)}
					<li data-set={key} class:next={key === nextKey}>
						{#if logged && !editing}
							<button
								class="logged state-layer"
								aria-label="Set {label}: {valueText(logged, timed)}. Correct"
								onclick={() => void edit(ref)}
							>
								<span class="no">{label}</span>
								<span class="value">
									{valueText(logged, timed)}
									{#if logged.exerciseId !== ref.slot.rx.exerciseId}
										<span class="other">{exercise.name}</span>
									{/if}
								</span>
								<span class="check"><Icon icon={CHECK_ICON} /></span>
							</button>
						{:else}
							{@const draft = draftOf(ref.slot, ref.index)}
							<div class="set">
								<span class="no">{label}</span>
								<label class="box" class:invalid={error?.field === 'weight'}>
									<input
										data-weight
										placeholder="BW"
										aria-invalid={error?.field === 'weight'}
										inputmode="decimal"
										enterkeyhint="next"
										autocomplete="off"
										aria-label="Weight in kg, Set {label}, {exercise.name}"
										value={draft.weight}
										oninput={(event) => {
											type(ref.slot, ref.index, 'weight', event.currentTarget.value);
											event.currentTarget.value = draftOf(ref.slot, ref.index).weight;
										}}
										onfocus={(event) => event.currentTarget.select()}
										onkeydown={(event) =>
											event.key === 'Enter' &&
											rowOf(key)?.querySelector<HTMLElement>('[data-reps]')?.focus()}
									/>
									<span aria-hidden="true">kg</span>
								</label>
								<label class="box" class:invalid={error?.field === 'reps'}>
									<input
										data-reps
										inputmode="numeric"
										enterkeyhint="done"
										autocomplete="off"
										aria-label="{timed ? 'Seconds' : 'Reps'}, Set {label}, {exercise.name}"
										aria-invalid={error?.field === 'reps'}
										value={draft.reps}
										oninput={(event) => {
											type(ref.slot, ref.index, 'reps', event.currentTarget.value);
											event.currentTarget.value = draftOf(ref.slot, ref.index).reps;
										}}
										onfocus={(event) => event.currentTarget.select()}
										onkeydown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
									/>
									<span aria-hidden="true">{timed ? 's' : 'reps'}</span>
								</label>
								<button
									class="log state-layer"
									onmousedown={keepFocus}
									onclick={(event) => log(ref, event)}
								>
									{editing ? 'Save' : 'Log'}
								</button>
							</div>
							{#if error}
								<p class="warn" class:left={error.field === 'weight'} role="alert">{error.text}</p>
							{/if}
							{#if editing}
								<div class="edit">
									<TextButton onclick={() => void clear(ref)}>Clear Set</TextButton>
									<TextButton onclick={cancelEdit}>Cancel</TextButton>
								</div>
							{/if}
						{/if}
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</div>
<div class="finish">
	<button class="finish-button state-layer" class:complete onclick={onfinish}>Finish</button>
</div>

<style>
	section {
		padding: 16px 0 20px;
		border-top: 1px solid var(--line);
	}
	section:first-child {
		border-top: 0;
		padding-top: 0;
	}
	.tag {
		margin: 0 0 8px;
		color: var(--accent);
	}
	.head {
		display: flex;
		align-items: flex-start;
		gap: 4px;
		margin-right: -12px;
	}
	.info {
		flex: 1;
		min-width: 0;
		padding-bottom: 12px;
	}
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		position: relative;
		padding: 4px 0;
		scroll-margin: 80px 0 8px;
	}
	li:has(> .set) {
		padding-bottom: 22px;
	}
	.set,
	.logged {
		display: grid;
		grid-template-columns: 32px 1fr 1fr 72px;
		align-items: center;
		gap: 8px;
	}
	.columns {
		text-align: center;
	}
	.no {
		font: 600 14px var(--font-num);
		color: var(--muted);
	}
	.next .no {
		color: var(--accent);
	}
	.box {
		display: flex;
		align-items: center;
		gap: 4px;
		height: 48px;
		padding: 0 10px;
		background: var(--surface);
		border: 1px solid var(--muted);
		border-radius: var(--radius);
	}
	.box:focus-within {
		border-color: var(--accent);
	}
	.box.invalid,
	.warn {
		border-color: var(--danger);
		color: var(--danger);
	}
	.box span {
		font: 12px var(--font-num);
		color: var(--muted);
	}
	input {
		flex: 1;
		min-width: 0;
		width: 100%;
		height: 100%;
		background: none;
		border: 0;
		outline: none;
		color: var(--ink);
		text-align: right;
		font: 600 20px var(--font-num);
	}
	.log {
		height: 48px;
		border-radius: var(--radius);
		border: 1px solid var(--line);
		font-weight: 700;
	}
	.next .log {
		border-color: var(--accent);
		background: var(--accent);
		color: var(--accent-ink);
	}
	.logged {
		grid-template-columns: 32px 1fr 72px;
		width: 100%;
		min-height: 48px;
		text-align: left;
		border-radius: var(--radius);
	}
	.value {
		font: 600 18px var(--font-num);
		text-align: center;
	}
	.other {
		display: block;
		font: 12px var(--font-ui);
		color: var(--muted);
	}
	.check {
		display: grid;
		place-items: center;
		color: var(--accent);
	}
	.warn {
		position: absolute;
		top: 54px;
		right: 80px;
		margin: 0;
		font-size: 14px;
	}
	.warn.left {
		right: auto;
		left: 40px;
	}
	input::placeholder {
		color: var(--muted);
	}
	.edit {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
		margin-top: 8px;
	}
	.finish {
		padding-top: 12px;
		border-top: 1px solid var(--line);
	}
	.finish-button {
		width: 100%;
		min-height: 56px;
		border-radius: var(--radius);
		border: 1px solid var(--accent);
		color: var(--accent);
		font-weight: 700;
	}
	.finish-button.complete {
		background: var(--accent);
		color: var(--accent-ink);
	}
</style>
