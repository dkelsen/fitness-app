<script lang="ts">
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { decimalOnly } from '#lib/components/decimal-field.js';
	import { enterMovesOn } from '#lib/components/enter-next.js';
	import { focusWhenOpen } from '#lib/components/focus.js';
	import Sheet from '#lib/components/Sheet.svelte';
	import WideButton from '#lib/components/settings/WideButton.svelte';
	import { watchHeight } from '#lib/components/watch-height.js';
	import { closeSheet } from '#lib/navigation/navigation.js';
	import type {
		LoggingExercise,
		LogResult,
		SetBox,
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
		box: SetBox;
		onlog: (set: SetDraft) => Promise<LogResult>;
		onclear: (set: SetPlace) => Promise<LogResult>;
	} = $props();

	const id = $props.id();

	// svelte-ignore state_referenced_locally
	let weight = $state(box.logged?.weight ?? '');
	// svelte-ignore state_referenced_locally
	let count = $state(box.logged?.count ?? '');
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
		else {
			if (saved.problems) errors = saved.problems;
			else problem = saved.problem;
			await showRefusal(form);
		}
		saving = false;
	}

	const place = () => ({ prescriptionId: exercise.id, number: box.number });

	function log(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
		event.preventDefault();
		void save(event.currentTarget, () => onlog({ ...place(), weight, count }));
	}

	function clear() {
		if (form) void save(form, () => onclear(place()));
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
		<h2>{exercise.exercise}</h2>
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
						aria-invalid={!!errors.weight}
						aria-describedby={errors.weight ? `${id}-weight-error` : undefined}
						{@attach decimalOnly}
						{@attach (field: HTMLElement) => focusWhenOpen(field)}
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
					aria-invalid={!!errors.count}
					aria-describedby={errors.count ? `${id}-count-error` : undefined}
					{@attach decimalOnly}
				/>
			</label>
		</div>
		<div class="problems" role="alert" bind:this={problemLines}>
			{problem}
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
			{#if box.logged}
				<WideButton variant="surface" onclick={clear}>Clear</WideButton>
			{/if}
			<div class="submit"><WideButton variant="primary" type="submit">Log</WideButton></div>
		</div>
	</form>
</Sheet>

<style>
	h2,
	p {
		margin: 0;
	}
	h2 {
		font-size: 19px;
		overflow-wrap: anywhere;
	}
	.set {
		margin: 4px 0 16px;
		color: var(--muted);
	}
	.fields {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	.text-field {
		min-width: 0;
		font-size: 14px;
		color: var(--muted);
	}
	.text-field input {
		width: 100%;
		min-width: 0;
		scroll-margin-block: 8px calc(var(--log-height) + 8px);
		font-family: var(--font-num);
	}
	.weight {
		position: relative;
	}
	.weight input {
		padding-right: 40px;
	}
	.unit {
		position: absolute;
		top: 50%;
		right: 12px;
		transform: translateY(-50%);
	}
	.log {
		position: sticky;
		bottom: 0;
		display: flex;
		gap: 12px;
		background: var(--raised);
	}
	.submit {
		flex: 1;
	}
	.problems {
		display: flex;
		flex-wrap: wrap;
		align-content: flex-start;
		column-gap: 12px;
		scroll-margin-bottom: var(--log-height);
		min-height: 2lh;
		margin-top: 8px;
		font-size: 14px;
		line-height: 1.43;
		color: var(--danger);
	}
	.of-field {
		min-width: calc(50% - 6px);
	}
	.count {
		margin-left: auto;
	}
</style>
