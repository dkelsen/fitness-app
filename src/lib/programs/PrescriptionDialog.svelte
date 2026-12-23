<script lang="ts">
	import { tick } from 'svelte';
	import FullScreenDialog from '#lib/components/FullScreenDialog.svelte';
	import { enterMovesOn } from '#lib/components/enter-next.js';
	import NumberField from '#lib/components/NumberField.svelte';
	import {
		MAX_REPS,
		MAX_SECONDS,
		MAX_SETS,
		prescriptionProblems,
		type PrescriptionDraft,
		type PrescriptionProblems
	} from './programs.js';

	let {
		title,
		subtitle,
		timed,
		start,
		draft = $bindable(),
		onsave
	}: {
		title: string;
		subtitle: string;
		timed: boolean;
		start: PrescriptionDraft;
		draft: PrescriptionDraft;
		onsave: (draft: PrescriptionDraft) => Promise<boolean>;
	} = $props();

	const unit = $derived(timed ? 'Seconds' : 'Reps');
	const suffix = $derived(timed ? 's' : 'reps');
	const max = $derived(timed ? MAX_SECONDS : MAX_REPS);
	const step = $derived(timed ? 5 : 1);

	let errors = $state<PrescriptionProblems>({});
	let saved = false;
	let form = $state<HTMLFormElement>();

	const dirty = () =>
		!saved &&
		(draft.sets !== start.sets ||
			draft.from !== start.from ||
			draft.to !== start.to ||
			draft.note !== start.note);

	async function save() {
		if (saved) return;
		errors = prescriptionProblems(draft, timed);
		if (errors.sets || errors.from || errors.to) {
			await tick();
			form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
			return;
		}
		saved = true;
		if (!(await onsave({ ...draft }))) saved = false;
	}
</script>

<FullScreenDialog
	name="prescription-edit"
	{title}
	{subtitle}
	{dirty}
	keep={() => {}}
	onsave={() => void save()}
>
	<form
		class="body"
		bind:this={form}
		{@attach enterMovesOn}
		novalidate
		onsubmit={(event) => {
			event.preventDefault();
			void save();
		}}
	>
		<NumberField
			label="Sets"
			suffix="sets"
			value={draft.sets}
			set={(sets: number | undefined) => {
				draft.sets = sets;
				errors.sets = undefined;
			}}
			max={MAX_SETS}
			error={errors.sets}
		/>
		<NumberField
			label="{unit} from"
			{suffix}
			value={draft.from}
			set={(from: number | undefined) => {
				draft.from = from;
				errors.from = undefined;
				errors.to = undefined;
			}}
			{step}
			{max}
			error={errors.from}
		/>
		<NumberField
			label="{unit} to"
			{suffix}
			value={draft.to}
			set={(to: number | undefined) => {
				draft.to = to;
				errors.from = undefined;
				errors.to = undefined;
			}}
			{step}
			{max}
			error={errors.to}
		/>
		<div class="field">
			<label class="label" for="prescription-note">Prescription note</label>
			<input
				id="prescription-note"
				bind:value={draft.note}
				autocomplete="off"
				aria-describedby="prescription-note-hint"
			/>
			<p class="hint" id="prescription-note-hint">Optional</p>
		</div>
	</form>
</FullScreenDialog>

<style>
	.body {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	input {
		font: 500 22px var(--font-ui);
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		padding: 12px;
	}
	input:focus {
		outline: none;
		border-color: var(--accent);
	}
	.hint {
		margin: 0;
		font-size: 13px;
		color: var(--muted);
	}
</style>
