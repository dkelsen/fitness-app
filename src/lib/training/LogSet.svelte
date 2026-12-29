<script lang="ts">
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { enterMovesOn } from '#lib/components/enter-next.js';
	import { focusWhenOpen } from '#lib/components/focus.js';
	import Sheet from '#lib/components/Sheet.svelte';
	import WideButton from '#lib/components/settings/WideButton.svelte';
	import { watchHeight } from '#lib/components/watch-height.js';
	import { closeSheet } from '#lib/navigation/navigation.js';
	import type { CommandResult } from '#lib/programs/programs.js';
	import { setValues } from './set-values.js';
	import type { LoggingExercise, SetBox, SetDraft } from './training.js';

	let {
		exercise,
		box,
		onlog
	}: {
		exercise: LoggingExercise;
		box: SetBox;
		onlog: (set: SetDraft) => Promise<CommandResult>;
	} = $props();

	// svelte-ignore state_referenced_locally
	let weight = $state(box.logged?.weight ?? '');
	// svelte-ignore state_referenced_locally
	let count = $state(box.logged?.count ?? '');
	let problem = $state<string>();
	let saving = false;
	let weightField = $state<HTMLInputElement>();
	let countField = $state<HTMLInputElement>();
	let problemLine = $state<HTMLElement>();
	let logHeight = $state(0);

	function keepFieldInView() {
		const field = [weightField, countField].find((one) => one === document.activeElement);
		if (!field) return;
		if (problem) problemLine?.scrollIntoView({ block: 'nearest' });
		field.scrollIntoView({ block: 'nearest' });
	}

	const followSheetHeight: Attachment<HTMLElement> = (form) =>
		form.parentElement ? watchHeight(form.parentElement, keepFieldInView) : undefined;

	async function showRefusal(form: HTMLFormElement) {
		await tick();
		if (!form.contains(document.activeElement)) {
			const field = setValues({ weight, count: '1' }) ? countField : weightField;
			field?.focus();
		}
		keepFieldInView();
	}

	async function log(event: SubmitEvent) {
		event.preventDefault();
		const form = event.currentTarget as HTMLFormElement;
		if (saving) return;
		saving = true;
		problem = undefined;
		const logged = await onlog({ prescriptionId: exercise.id, number: box.number, weight, count });
		if (logged.ok) await closeSheet();
		else {
			problem = logged.problem;
			await showRefusal(form);
		}
		saving = false;
	}
</script>

<Sheet label={`${exercise.exercise}, Set ${box.number}`} wholeAtOnce>
	<form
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
				/>
			</label>
		</div>
		<p class="problem" role="alert" bind:this={problemLine}>{problem}</p>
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
		background: var(--raised);
	}
	.problem {
		scroll-margin-bottom: var(--log-height);
		min-height: 2lh;
		margin-top: 8px;
		font-size: 14px;
		line-height: 1.43;
		color: var(--danger);
	}
</style>
