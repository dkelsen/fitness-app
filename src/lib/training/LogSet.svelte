<script lang="ts">
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { decimalOnly } from '#lib/components/decimal-field.js';
	import { enterMovesOn } from '#lib/components/enter-next.js';
	import { focusWhenOpen } from '#lib/components/focus.js';
	import IconButton from '#lib/components/IconButton.svelte';
	import { guardSecondTap } from '#lib/components/motion.js';
	import Sheet from '#lib/components/Sheet.svelte';
	import WideButton from '#lib/components/settings/WideButton.svelte';
	import { watchHeight } from '#lib/components/watch-height.js';
	import { ACTION_ICONS } from '#lib/exercises/item-action.js';
	import { closeSheet } from '#lib/navigation/navigation.js';
	import { isFinishFirst } from '#lib/problem/finish-first.js';
	import { showFinishFirst } from '#lib/problem/problem.svelte.js';
	import type {
		LoggingBox,
		LoggingExercise,
		LogResult,
		SetDraft,
		SetPlace,
		SetProblems
	} from './training.js';

	let {
		exercise,
		box,
		onlog,
		onclear
	}: {
		exercise: LoggingExercise;
		box: LoggingBox;
		onlog: (set: SetDraft) => Promise<LogResult>;
		onclear: (set: SetPlace) => Promise<LogResult>;
	} = $props();

	const id = $props.id();

	// svelte-ignore state_referenced_locally
	let weight = $state(box.start.weight);
	// svelte-ignore state_referenced_locally
	let count = $state(box.start.count);
	// svelte-ignore state_referenced_locally
	const { weightKnown } = box;
	let errors = $state<SetProblems>({});
	let problem = $state<string>();
	let saving = false;
	let form = $state<HTMLFormElement>();
	let weightField = $state<HTMLInputElement>();
	let countField = $state<HTMLInputElement>();
	let problemLines = $state<HTMLElement>();
	let logHeight = $state(0);

	function keepFieldInView() {
		const field = [weightField, countField].find((one) => one === document.activeElement);
		if (!field) return;
		if (problem || errors.weight || errors.count)
			problemLines?.scrollIntoView({ block: 'nearest' });
		field.scrollIntoView({ block: 'nearest' });
	}

	const followSheetHeight: Attachment<HTMLElement> = (form) =>
		form.parentElement ? watchHeight(form.parentElement, keepFieldInView) : undefined;

	async function showRefusal(form: HTMLFormElement) {
		await tick();
		const wrong = form.querySelector<HTMLElement>('[aria-invalid="true"]');
		if (wrong) wrong.focus();
		else if (!form.contains(document.activeElement)) countField?.focus();
		keepFieldInView();
	}

	async function save(form: HTMLFormElement, write: () => Promise<LogResult>) {
		if (saving) return;
		saving = true;
		problem = undefined;
		errors = {};
		const saved = await write();
		if (saved.ok) await closeSheet();
		else if (isFinishFirst(saved)) showFinishFirst(saved);
		else {
			if (saved.problems) errors = saved.problems;
			else problem = saved.problem;
			await showRefusal(form);
		}
		saving = false;
	}

	function log(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		void save(event.currentTarget, () => onlog({ ...box.place, weight, count }));
	}

	async function clearSet() {
		const cleared = await onclear(box.place);
		if (cleared.ok) guardSecondTap();
		return cleared;
	}

	function clear() {
		if (form) void save(form, clearSet);
	}
</script>

<Sheet label={`${exercise.exercise}, Set ${box.number}`} wholeAtOnce>
	<form
		bind:this={form}
		onsubmit={log}
		novalidate
		autocomplete="off"
		style:--log-height={`${logHeight}px`}
		{@attach enterMovesOn}
		{@attach followSheetHeight}
	>
		<div class="head">
			<h2>{exercise.exercise}</h2>
			{#if box.logged}
				<IconButton
					label="Clear"
					icon={ACTION_ICONS.delete}
					danger
					tip="above"
					align="end"
					onclick={clear}
				/>
			{/if}
		</div>
		<p class="set">Set {box.number}</p>
		<div class="fields">
			<label class="text-field">
				Weight
				<span class="weight">
					<input
						inputmode="decimal"
						bind:value={weight}
						bind:this={weightField}
						oninput={() => (errors.weight = undefined)}
						onfocus={(event) => event.currentTarget.select()}
						aria-invalid={!!errors.weight}
						aria-describedby={errors.weight ? `${id}-weight-error` : undefined}
						{@attach decimalOnly}
						{@attach (field: HTMLElement) => focusWhenOpen(field, () => !weightKnown)}
					/>
					<span class="unit" aria-hidden="true">kg</span>
				</span>
			</label>
			<label class="text-field">
				{exercise.timed ? 'Seconds' : 'Reps'}
				<input
					inputmode={exercise.timed ? 'numeric' : 'decimal'}
					bind:value={count}
					bind:this={countField}
					oninput={() => (errors.count = undefined)}
					onfocus={(event) => event.currentTarget.select()}
					aria-invalid={!!errors.count}
					aria-describedby={errors.count ? `${id}-count-error` : undefined}
					{@attach decimalOnly}
					{@attach (field: HTMLElement) => focusWhenOpen(field, () => weightKnown)}
				/>
			</label>
		</div>
		<div class="problems" role="alert" bind:this={problemLines}>
			{#if problem}<p class="whole">{problem}</p>{/if}
			{#if errors.weight}
				<p class="of-field" id="{id}-weight-error">{errors.weight}</p>
			{/if}
			{#if errors.count}
				<p class="of-field count" id="{id}-count-error">{errors.count}</p>
			{/if}
		</div>
		<div
			class="log"
			{@attach (bar: HTMLElement) => watchHeight(bar, (height) => (logHeight = height))}
		>
			<WideButton variant="primary" type="submit">Log</WideButton>
		</div>
	</form>
</Sheet>

<style>
	h2,
	p {
		margin: 0;
	}
	.head {
		display: flex;
		align-items: flex-start;
		gap: var(--space-xs);
	}
	.head :global(.icon-button:focus-visible) {
		outline-offset: -3px;
	}
	h2 {
		flex: 1;
		min-width: 0;
		padding-block: calc((48px - 1lh) / 2);
		font-size: 19px;
		overflow-wrap: anywhere;
	}
	.set {
		margin: -6px 0 16px;
		color: var(--muted);
	}
	.fields,
	.problems {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--space-sm);
	}
	@media (max-width: 411px) {
		.fields,
		.problems {
			grid-template-columns: 12fr 7fr;
			gap: var(--space-xs);
		}
	}
	.text-field {
		min-width: 0;
		font-size: 14px;
		color: var(--muted);
	}
	.text-field input {
		width: 100%;
		min-width: 0;
		padding-inline: 8px;
		scroll-margin-block: 8px calc(var(--log-height) + 8px);
		font-family: var(--font-num);
	}
	.weight {
		position: relative;
	}
	.weight input {
		padding-right: calc(0.8em + 10px);
	}
	.unit {
		position: absolute;
		top: 50%;
		right: 8px;
		transform: translateY(-50%);
	}
	.log {
		position: sticky;
		bottom: 0;
		background: var(--raised);
	}
	.problems {
		align-content: start;
		scroll-margin-bottom: var(--log-height);
		min-height: 2lh;
		margin-top: 8px;
		font-size: 14px;
		line-height: 1.43;
		color: var(--danger);
	}
	.whole {
		grid-column: 1 / -1;
	}
	.of-field {
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.count {
		grid-column: 2;
	}
</style>
