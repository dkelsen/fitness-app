<script lang="ts">
	import { tick } from 'svelte';
	import FullScreenDialog from '#lib/components/FullScreenDialog.svelte';
	import { enterMovesOn } from '#lib/components/enter-next.js';
	import NumberField from '#lib/components/NumberField.svelte';
	import NoteField from '#lib/exercises/NoteField.svelte';
	import {
		MAX_REPS,
		MAX_SECONDS,
		MAX_SETS,
		prescriptionProblems,
		sameNumbers,
		type PrescriptionForm,
		type PrescriptionProblems
	} from './programs.js';

	let {
		title,
		subtitle,
		timed,
		noteFixed = false,
		start,
		draft = $bindable(),
		from,
		onsave
	}: {
		title: string;
		subtitle: string;
		timed: boolean;
		noteFixed?: boolean;
		start: PrescriptionForm;
		draft: PrescriptionForm;
		from?: DOMRect;
		onsave: (draft: PrescriptionForm) => Promise<boolean>;
	} = $props();

	const unit = $derived(timed ? 'Seconds' : 'Reps');
	const suffix = $derived(timed ? 's' : 'reps');
	const max = $derived(timed ? MAX_SECONDS : MAX_REPS);
	const step = $derived(timed ? 5 : 1);

	let errors = $state<PrescriptionProblems>({});
	let saved = false;
	let form = $state<HTMLFormElement>();

	const dirty = () =>
		!saved && (!sameNumbers(draft, start) || draft.exerciseNote !== start.exerciseNote);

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
	{from}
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
		{#if draft.exerciseNote !== undefined && !noteFixed}
			<NoteField
				label="Exercise Note"
				hint="Shows everywhere you do this Exercise"
				bind:value={draft.exerciseNote}
			/>
		{:else if draft.exerciseNote}
			<dl>
				<dt class="label">Exercise Note</dt>
				<dd>{draft.exerciseNote}</dd>
			</dl>
		{/if}
	</form>
</FullScreenDialog>

<style>
	.body {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}
	dl {
		margin: 0;
	}
	dd {
		margin: 4px 0 0;
		font-size: 17px;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
</style>
