<!--
	The add and edit dialog, full screen: a name, Logged as, a required primary Muscle and
	optional secondary Muscles. Save is never disabled: on Save, each missing or wrong field
	shows its error under it. A name another Exercise already has shows its error at once.
	When adding, "Already have it?" shows close matches as the name is typed; it warns but
	never blocks. When editing, the dialog starts from the stored name: an Exercise shown as
	"Name (2)" starts as "Name", with the clash message, so the Owner must rename it before
	saving. When editing an Exercise with logged Sets, Logged as is fixed and not shown. Each
	Muscle row opens a sheet of Muscles, grouped by Muscle Group, on top of the dialog.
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
	/** Why the last Save failed, when no field says it. */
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

	function tap(muscle: MuscleKey) {
		if (picking === 'primary') {
			primaryMuscle = primaryMuscle === muscle ? undefined : muscle;
			secondaryMuscles = secondaryMuscles.filter((other) => other !== muscle);
			// One pick is the whole choice.
			void closeSheet();
		} else if (muscle !== primaryMuscle) {
			secondaryMuscles = secondaryMuscles.includes(muscle)
				? secondaryMuscles.filter((other) => other !== muscle)
				: [...secondaryMuscles, muscle];
		}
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
		{#if failed}
			<p class="warn" role="alert">{failed}</p>
		{/if}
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
					<button type="button" onclick={() => leaveFor(match)}>
						{match.name}<span>{closeMatchTag(match)}</span>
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

{#if openSheetName() === 'exercise-muscles' && picking}
	<Sheet label={picking === 'primary' ? 'Primary muscle' : 'Secondary muscles'}>
		<div class="label">
			{picking === 'primary' ? 'Primary muscle · pick one' : 'Secondary muscle(s) · pick any'}
		</div>
		<div class="list">
			{#each MUSCLE_GROUPS as group (group.name)}
				<div class="label grp">{group.name}</div>
				{#each group.muscles as muscle (muscle)}
					{@const on =
						picking === 'primary' ? primaryMuscle === muscle : secondaryMuscles.includes(muscle)}
					{@const off = picking === 'secondary' && primaryMuscle === muscle}
					<button
						type="button"
						class="m"
						class:on
						aria-pressed={on}
						disabled={off}
						onclick={() => tap(muscle)}
					>
						{muscleName(muscle)}<span aria-hidden="true">{off ? 'PRIMARY' : on ? '✓' : ''}</span>
					</button>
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
		justify-content: space-between;
		gap: 12px;
		width: 100%;
		padding: 8px 0;
		border-bottom: 1px solid var(--line);
		text-align: left;
	}
	.close span {
		flex: none;
		font: 12px var(--font-num);
		color: var(--muted);
		text-transform: uppercase;
	}
	.seg {
		display: flex;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		overflow: hidden;
	}
	.seg button {
		flex: 1;
		padding: 10px;
		color: var(--muted);
	}
	.seg .on {
		background: var(--surface);
		color: var(--accent);
	}
	.rows {
		border-top: 1px solid var(--line);
	}
	.pick {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 12px;
		width: 100%;
		padding: 14px 0;
		border-bottom: 1px solid var(--line);
		text-align: right;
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
	.grp {
		margin: 14px 0 2px;
		color: var(--dim);
	}
	.m {
		display: flex;
		justify-content: space-between;
		width: 100%;
		padding: 11px 0;
		border-bottom: 1px solid var(--line);
		font-size: 17px;
		text-align: left;
	}
	.m.on {
		color: var(--accent);
	}
	.m:disabled {
		color: var(--dim);
	}
	.m span {
		font: 12px var(--font-num);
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
