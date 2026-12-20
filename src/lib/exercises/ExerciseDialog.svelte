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
	import { keepDraft, takeKeptDraft } from './kept-draft.js';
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
		draftName?: string;
		exercises: readonly Exercise[];
		editing?: Exercise;
		loggedAsFixed?: boolean;
		onsave: (draft: ExerciseDraft) => Promise<string | undefined>;
		onopen?: (exercise: Exercise) => void;
		growFrom?: DOMRect;
	} = $props();

	// svelte-ignore state_referenced_locally
	const start: ExerciseDraft = editing
		? draftOf(editing)
		: { name: draftName, primaryMuscle: undefined, secondaryMuscles: [], timed: false };
	// svelte-ignore state_referenced_locally
	const key = editing?.id ?? 'new';
	const back = takeKeptDraft(key);
	const from = back?.draft ?? start;

	let name = $state(from.name);
	let timed = $state(from.timed);
	let primaryMuscle = $state<MuscleKey | undefined>(from.primaryMuscle);
	let secondaryMuscles = $state<MuscleKey[]>([...from.secondaryMuscles]);
	// svelte-ignore state_referenced_locally
	const title = editing ? 'Edit Exercise' : 'New Exercise';
	let picking = $state<'primary' | 'secondary' | undefined>(undefined);
	let tried = $state(back?.tried ?? false);
	let saved = false;
	let failed = $state<string>();

	const draft = $derived({ name, primaryMuscle, secondaryMuscles, timed });
	const clash = $derived(!!sameName(name, exercises, editing));
	const nameError = $derived(
		clash ? NAME_TAKEN : tried && !normalizeName(name) ? 'Name the Exercise.' : undefined
	);
	const muscleError = $derived(tried && !primaryMuscle ? 'Pick a primary Muscle.' : undefined);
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
		keepDraft({
			key,
			draft: { name, primaryMuscle, secondaryMuscles: [...secondaryMuscles], timed },
			tried
		});
	}

	function pick(which: 'primary' | 'secondary') {
		picking = which;
		void openSheet('exercise-muscles');
	}

	function choosePrimary(muscle: MuscleKey) {
		primaryMuscle = muscle;
		secondaryMuscles = secondaryMuscles.filter((other) => other !== muscle);
	}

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
					{secondaryMuscles.map(muscleName).join(' · ') || 'None'} ›
				</span>
			</button>
		</div>
		<p class="hint"><span aria-hidden="true">*</span> Required</p>
	</form>
</FullScreenDialog>

{#if openSheetName() === 'save-failed' && failed}
	<BasicDialog
		headline={editing ? "Couldn't save changes" : "Couldn't add the Exercise"}
		text={failed}
	>
		<button class="btn" onclick={() => void closeSheet()}>Keep editing</button>
	</BasicDialog>
{/if}

{#if openSheetName() === 'exercise-muscles' && picking}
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
		gap: 2px;
	}
	.seg button {
		flex: 1;
		min-height: 48px;
		padding: 10px;
		border-radius: 8px;
		background: var(--surface);
		color: var(--muted);
		transition:
			border-radius var(--motion-spatial-fast) var(--motion-spatial),
			background-color var(--motion-effects-duration) var(--motion-effects),
			color var(--motion-effects-duration) var(--motion-effects);
	}
	.seg button:first-child {
		border-radius: 24px 8px 8px 24px;
	}
	.seg button:last-child {
		border-radius: 8px 24px 24px 8px;
	}
	.seg button.on {
		border-radius: 24px;
		background: var(--raised);
		color: var(--accent);
	}
	@media (prefers-reduced-motion: reduce) {
		.seg button {
			transition:
				background-color var(--motion-reduced-duration) linear,
				color var(--motion-reduced-duration) linear;
		}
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
		color: var(--muted);
	}
	.need {
		color: var(--accent);
	}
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
	.m + .m {
		border-top: 1px solid var(--line);
	}
	.m > span:first-child {
		flex: 1;
	}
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
