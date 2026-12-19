<!--
	PROTOTYPE (issue #12): edit one Prescription in the shared full-screen dialog: ✕, the
	Exercise name, Save. Sets, then the Rep Range (or the Time Range in seconds, in steps of
	5) as two number fields, then the Prescription note. The fields edit a draft that the
	Program page owns, so it lives through Back and "Discard changes?". Save is never
	disabled: it shows every error under its field. Delete, order and Supersets live on the
	Workout Day's rows.
-->
<script lang="ts">
	import FullScreenDialog from '#lib/components/FullScreenDialog.svelte';
	import NumberField from './NumberField.svelte';
	import { exercise, type Draft, type Prescription } from './data.svelte.js';

	let {
		item,
		draft = $bindable(),
		onsave
	}: {
		item: Prescription;
		/** The values being edited (a $state object owned by the caller). */
		draft: Draft;
		onsave: () => void;
	} = $props();

	const ex = $derived(exercise(item.exerciseId));
	const step = $derived(ex.timed ? 5 : 1);
	const max = $derived(ex.timed ? 600 : 100);
	const unit = $derived(ex.timed ? 'Seconds' : 'Reps');
	const suffix = $derived(ex.timed ? 's' : 'reps');

	let errors = $state<{ sets?: string; low?: string; high?: string }>({});

	/** Set on a Save that passes, so the dialog closes without asking. */
	let saved = false;
	const dirty = () =>
		!saved &&
		(draft.sets !== item.sets ||
			draft.low !== item.low ||
			draft.high !== item.high ||
			draft.note !== item.note);

	function save() {
		const found: typeof errors = {};
		if (!(draft.sets >= 1 && draft.sets <= 10)) found.sets = 'Enter 1 to 10 Sets.';
		if (!(draft.low >= 1 && draft.low <= max)) found.low = `Enter 1 to ${max}.`;
		if (!(draft.high >= 1 && draft.high <= max)) found.high = `Enter 1 to ${max}.`;
		else if (!found.low && draft.high < draft.low)
			found.high = `Enter ${draft.low} or more: the range starts at ${draft.low}.`;
		errors = found;
		if (Object.keys(found).length) return;
		saved = true;
		onsave();
	}
</script>

<FullScreenDialog name="proto-presc" title={ex.name} {dirty} keep={() => {}} onsave={save}>
	<div class="body">
		<p class="label">{ex.timed ? 'Timed · ' : ''}{ex.muscle}</p>
		<NumberField
			label="Sets"
			suffix="sets"
			value={draft.sets}
			set={(n: number) => (draft.sets = n)}
			max={10}
			error={errors.sets}
		/>
		<NumberField
			label="{unit} from"
			{suffix}
			value={draft.low}
			set={(n: number) => (draft.low = n)}
			{step}
			{max}
			error={errors.low}
		/>
		<NumberField
			label="{unit} to"
			{suffix}
			value={draft.high}
			set={(n: number) => (draft.high = n)}
			{step}
			{max}
			error={errors.high}
		/>
		<div class="field">
			<label class="label" for="prescription-note">Prescription note</label>
			<input id="prescription-note" autocomplete="off" bind:value={draft.note} />
		</div>
	</div>
</FullScreenDialog>

<style>
	.body {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}
	.body > .label {
		margin: 0;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	input {
		font: 17px var(--font-ui);
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		padding: 14px 12px;
	}
	input:focus {
		outline: none;
		border-color: var(--accent);
	}
</style>
