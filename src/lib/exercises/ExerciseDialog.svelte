<!--
	The add and edit dialog, full screen: a name, Logged as, a required primary Muscle and
	optional secondary Muscles. Save is never disabled: on Save, each missing or wrong field
	shows its error under it. A name another Exercise already has shows its error at once.
	When adding, "Already have it?" shows close matches as the name is typed; it warns but
	never blocks. When editing, the dialog starts from the stored name: an Exercise shown as
	"Name (2)" starts as "Name", with the clash message, so the Owner must rename it before
	saving. When editing an Exercise with logged Sets, Logged as is fixed and not shown. Each
	Muscle row opens a sheet of Muscles, grouped by Muscle Group, on top of the dialog: radio
	buttons for the one primary Muscle (a pick closes the sheet), checkboxes for the
	secondary ones. A Save that fails for a reason no field shows (the Device store refused
	it) says why in a basic dialog, and the form stays as it was.
-->
<script lang="ts" module>
	/** The values kept when Back closed the dialog with changes, for when it opens again. */
	let kept: { key: string; draft: ExerciseDraft; tried: boolean } | undefined;

	/** The kept values for `key`, once; they are gone after. */
	function takeKept(key: string) {
		const found = kept?.key === key ? kept : undefined;
		kept = undefined;
		return found;
	}
</script>

<script lang="ts">
	import { tick } from 'svelte';
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import FullScreenDialog from '#lib/components/FullScreenDialog.svelte';
	import Sheet from '#lib/components/Sheet.svelte';
	import { closeSheet, openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import {
		draftOf,
		draftProblem,
		NAME_TAKEN,
		normalizeName,
		sameName,
		type Exercise,
		type ExerciseDraft
	} from './exercises.js';
	import { MUSCLE_GROUPS, muscleName, type MuscleKey } from './muscles.js';
	import { closeMatchTag, closeMatches } from './search.js';

	let {
		draftName = '',
		exercises,
		editing,
		loggedAsFixed = false,
		onsave,
		onopen,
		growFrom
	}: {
		/** The name typed in the field that opened the dialog. */
		draftName?: string;
		/** Every other shown Exercise, for the name check. */
		exercises: readonly Exercise[];
		/** The Exercise to edit. Without it, the dialog adds a new one. */
		editing?: Exercise;
		/** Hides Logged as: the Exercise being edited has logged Sets. */
		loggedAsFixed?: boolean;
		/**
		 * Saves the draft: adds the new Exercise, or edits `editing`, and closes the dialog.
		 * Gives back why it could not, if it could not.
		 */
		onsave: (draft: ExerciseDraft) => Promise<string | undefined>;
		/** Opens a close match's page. Needed when adding. */
		onopen?: (exercise: Exercise) => void;
		/** The FAB's box, when the FAB opened the dialog: it grows out of the FAB. */
		growFrom?: DOMRect;
	} = $props();

	// The dialog copies its start values once; it is mounted anew each time it opens.
	// The stored name, not a "(2)" the safety rule shows, so a clash shows its message.
	// svelte-ignore state_referenced_locally
	const start: ExerciseDraft = editing
		? draftOf(editing)
		: { name: draftName, primaryMuscle: undefined, secondaryMuscles: [], timed: false };
	// svelte-ignore state_referenced_locally
	const key = editing?.id ?? 'new';
	const back = takeKept(key);
	const from = back?.draft ?? start;

	let name = $state(from.name);
	let timed = $state(from.timed);
	let primaryMuscle = $state<MuscleKey | undefined>(from.primaryMuscle);
	let secondaryMuscles = $state<MuscleKey[]>([...from.secondaryMuscles]);
	// svelte-ignore state_referenced_locally
	const title = editing ? 'Edit Exercise' : 'New Exercise';
	let picking = $state<'primary' | 'secondary' | undefined>(undefined);
	/** Set by Save: from then on every error shows. */
	let tried = $state(back?.tried ?? false);
	/** Set while saving and after, so closing the dialog asks nothing. */
	let saved = false;
	/** Why the last Save failed, when no field says it: the save-failed dialog shows it. */
	let failed = $state<string>();

	const draft = $derived({ name, primaryMuscle, secondaryMuscles, timed });
	const clash = $derived(!!sameName(name, exercises, editing));
	const nameError = $derived(
		clash ? NAME_TAKEN : tried && !normalizeName(name) ? 'Name the Exercise.' : undefined
	);
	const muscleError = $derived(tried && !primaryMuscle ? 'Pick a primary Muscle.' : undefined);
	// "Already have it?" only when adding.
	const close = $derived(editing ? [] : closeMatches(exercises, name));

	function dirty(): boolean {
		return (
			!saved &&
			(name !== start.name ||
				timed !== start.timed ||
				primaryMuscle !== start.primaryMuscle ||
				secondaryMuscles.length !== start.secondaryMuscles.length ||
				secondaryMuscles.some((muscle) => !start.secondaryMuscles.includes(muscle)))
		);
	}

	function keep() {
		// From the state itself: it runs after the dialog is gone.
		kept = {
			key,
			draft: { name, primaryMuscle, secondaryMuscles: [...secondaryMuscles], timed },
			tried
		};
	}

	function pick(which: 'primary' | 'secondary') {
		picking = which;
		void openSheet('exercise-muscles');
	}

	/** The primary Muscle: a radio, so one is always the choice once picked. */
	function choosePrimary(muscle: MuscleKey) {
		primaryMuscle = muscle;
		secondaryMuscles = secondaryMuscles.filter((other) => other !== muscle);
	}

	/**
	 * A tap on a primary Muscle's radio: one pick is the whole choice, so the sheet closes.
	 * The arrow keys only move the choice (their click has no pointer, `detail` 0), so the
	 * keyboard can look through the list first, then confirm with Space or Enter.
	 */
	function confirmPrimary(event: MouseEvent) {
		if (event.detail > 0) void closeSheet();
	}

	function radioKey(event: KeyboardEvent, muscle: MuscleKey) {
		if (event.key !== ' ' && event.key !== 'Enter') return;
		event.preventDefault();
		choosePrimary(muscle);
		void closeSheet();
	}

	function toggleSecondary(muscle: MuscleKey) {
		secondaryMuscles = secondaryMuscles.includes(muscle)
			? secondaryMuscles.filter((other) => other !== muscle)
			: [...secondaryMuscles, muscle];
	}

	let form = $state<HTMLFormElement>();

	async function submit() {
		if (saved) return;
		tried = true;
		failed = undefined;
		if (draftProblem(draft, exercises, editing)) {
			// Focus the first field that says what to fix, once its error shows.
			await tick();
			form?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid]')?.focus();
			return;
		}
		saved = true;
		const problem = await onsave({ ...draft, secondaryMuscles: [...secondaryMuscles] });
		if (problem) {
			saved = false;
			failed = problem;
			await openSheet('save-failed');
		}
	}

	function leaveFor(match: Exercise) {
		saved = true;
		onopen?.(match);
	}
</script>

<FullScreenDialog
	name={editing ? 'exercise-edit' : 'exercise-add'}
	{title}
	{dirty}
	{keep}
	from={growFrom}
	onsave={() => void submit()}
>
	<form
		class="body"
		bind:this={form}
		novalidate
		onsubmit={(event) => {
			event.preventDefault();
			void submit();
		}}
	>
		<div class="field">
			<label class="label" for="exercise-name">Name <span aria-hidden="true">*</span></label>
			<input
				id="exercise-name"
				class="name"
				bind:value={name}
				placeholder="e.g. Belt Squat"
				autocomplete="off"
				required
				aria-invalid={!!nameError}
				aria-describedby={nameError ? 'exercise-name-error' : undefined}
				{@attach (element: HTMLInputElement) => {
					if (editing || back) return;
					const timer = setTimeout(() => element.focus(), 50);
					return () => clearTimeout(timer);
				}}
			/>
			{#if nameError}
				<p class="warn" id="exercise-name-error" role="alert">{nameError}</p>
			{/if}
		</div>

		{#if close.length}
			<section class="close" aria-labelledby="already">
				<div class="label" id="already">Already have it?</div>
				{#each close as match (match.id)}
					<!-- An M3 list item: the name, then its Muscle (or Archived) as supporting text. -->
					<button type="button" onclick={() => leaveFor(match)}>
						<span class="match">{match.name}</span>
						{#if closeMatchTag(match)}<span class="support">{closeMatchTag(match)}</span>{/if}
					</button>
				{/each}
			</section>
		{/if}

		{#if !loggedAsFixed}
			<div class="label">Logged as</div>
			<div class="seg" role="group" aria-label="Logged as">
				<button
					type="button"
					class:on={!timed}
					aria-pressed={!timed}
					onclick={() => (timed = false)}
				>
					Weight × reps
				</button>
				<button type="button" class:on={timed} aria-pressed={timed} onclick={() => (timed = true)}>
					Seconds held
				</button>
			</div>
		{/if}

		<div class="rows">
			<button
				type="button"
				class="pick"
				data-invalid={muscleError ? true : undefined}
				aria-describedby={muscleError ? 'exercise-muscle-error' : undefined}
				onclick={() => pick('primary')}
			>
				<span class="label">Primary muscle <span aria-hidden="true">*</span></span>
				<span class:need={!primaryMuscle}>
					{primaryMuscle ? muscleName(primaryMuscle) : 'Pick one'} ›
				</span>
			</button>
			{#if muscleError}
				<p class="warn" id="exercise-muscle-error" role="alert">{muscleError}</p>
			{/if}
			<button type="button" class="pick" onclick={() => pick('secondary')}>
				<span class="label">Secondary muscle(s)</span>
				<span class:none={!secondaryMuscles.length}>
					{secondaryMuscles.map(muscleName).join(', ') || 'None'} ›
				</span>
			</button>
		</div>
		<p class="hint"><span aria-hidden="true">*</span> Required</p>
	</form>
</FullScreenDialog>

{#if openSheetName() === 'save-failed' && failed}
	<!-- dialog-and-full-screen-form.md rule 9: a failed Save shows in a basic dialog. -->
	<BasicDialog
		headline={editing ? "Couldn't save changes" : "Couldn't add the Exercise"}
		text={failed}
	>
		<button class="btn" onclick={() => void closeSheet()}>Keep editing</button>
	</BasicDialog>
{/if}

{#if openSheetName() === 'exercise-muscles' && picking}
	<!-- The primary Muscle is one choice: radio buttons. The secondary ones are any number:
	     checkboxes (selection-controls.md). -->
	<Sheet label={picking === 'primary' ? 'Primary muscle' : 'Secondary muscles'}>
		<div class="label">
			{picking === 'primary' ? 'Primary muscle · pick one' : 'Secondary muscle(s) · pick any'}
		</div>
		<div
			class="list"
			role={picking === 'primary' ? 'radiogroup' : 'group'}
			aria-label={picking === 'primary' ? 'Primary muscle' : 'Secondary muscles'}
		>
			{#each MUSCLE_GROUPS as group (group.name)}
				<div class="label grp" aria-hidden="true">{group.name}</div>
				{#each group.muscles as muscle (muscle)}
					{#if picking === 'primary'}
						<label class="m">
							<span>{muscleName(muscle)}</span>
							<input
								type="radio"
								name="primary-muscle"
								value={muscle}
								checked={primaryMuscle === muscle}
								onchange={() => choosePrimary(muscle)}
								onclick={confirmPrimary}
								onkeydown={(event) => radioKey(event, muscle)}
							/>
						</label>
					{:else}
						{@const off = primaryMuscle === muscle}
						{@const on = secondaryMuscles.includes(muscle)}
						<label class="m" class:off>
							<span class="text">
								<span>{muscleName(muscle)}</span>
								{#if off}<span class="support" aria-hidden="true">Primary</span>{/if}
							</span>
							<input
								type="checkbox"
								checked={on}
								disabled={off}
								onchange={() => toggleSecondary(muscle)}
							/>
						</label>
					{/if}
				{/each}
			{/each}
		</div>
	</Sheet>
{/if}

<style>
	.body {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	input.name {
		font: 500 22px var(--font-ui);
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		padding: 12px;
	}
	input.name:focus {
		outline: none;
		border-color: var(--accent);
	}
	.warn {
		margin: 0;
		color: var(--danger);
	}
	.close button {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 2px;
		width: 100%;
		min-height: 48px;
		padding: 8px 0;
		text-align: left;
	}
	/* Dividers go between list items only (DESIGN.md): a line above every item but the first. */
	.close button + button {
		border-top: 1px solid var(--line);
	}
	.match {
		overflow-wrap: anywhere;
	}
	.close .support {
		font-size: 14px;
		color: var(--muted);
	}
	.seg {
		display: flex;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		overflow: hidden;
	}
	.seg button {
		flex: 1;
		min-height: 48px;
		padding: 10px;
		color: var(--muted);
	}
	.seg .on {
		background: var(--surface);
		color: var(--accent);
	}
	.pick {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 12px;
		width: 100%;
		padding: 14px 0;
		text-align: right;
	}
	.pick ~ .pick {
		border-top: 1px solid var(--line);
	}
	.pick .label {
		flex: none;
	}
	.none {
		color: var(--dim);
	}
	.need {
		color: var(--accent);
	}
	/* A Muscle Group is a list subheader, as on the Muscle Group pages: the label style in
	   the accent colour, with room above. */
	.grp {
		margin: 20px 0 2px;
		color: var(--accent);
	}
	.m {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 48px;
		font-size: 17px;
		cursor: pointer;
	}
	/* Only between two Muscles of one group: the last of a group has no line. */
	.m + .m {
		border-top: 1px solid var(--line);
	}
	.m > span:first-child {
		flex: 1;
	}
	/* M3 disabled: the text and the control in on-surface at 38%. */
	.m.off {
		cursor: default;
	}
	.m.off > * {
		opacity: 0.38;
	}
	.text {
		display: flex;
		flex-direction: column;
	}
	.text .support {
		font-size: 14px;
	}
	/* Our look for the controls: a ring for a radio, a rounded box for a checkbox. The
	   control alone shows the choice, in the accent colour; the label keeps the text colour,
	   so a chosen Muscle never looks like a Muscle Group subheader. */
	.m input {
		appearance: none;
		flex: none;
		display: grid;
		place-items: center;
		width: 20px;
		height: 20px;
		margin: 0 2px;
		border: 2px solid var(--muted);
		cursor: inherit;
	}
	.m input[type='radio'] {
		border-radius: 50%;
	}
	.m input[type='checkbox'] {
		border-radius: 4px;
	}
	.m input:checked {
		border-color: var(--accent);
	}
	.m input[type='radio']:checked::after {
		content: '';
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: var(--accent);
	}
	.m input[type='checkbox']:checked {
		background: var(--accent);
	}
	.m input[type='checkbox']:checked::after {
		content: '';
		width: 5px;
		height: 10px;
		margin-top: -2px;
		border: solid var(--accent-ink);
		border-width: 0 2px 2px 0;
		transform: rotate(45deg);
	}
	.m input:disabled {
		border-color: var(--ink);
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	input.name[aria-invalid='true'] {
		border-color: var(--danger);
	}
	.hint {
		margin: 0;
		font-size: 13px;
		color: var(--muted);
	}
</style>
