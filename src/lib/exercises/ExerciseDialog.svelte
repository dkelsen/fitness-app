<script lang="ts">
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import ButtonGroup from '#lib/components/ButtonGroup.svelte';
	import { focusWhenOpen } from '#lib/components/focus.js';
	import FullScreenDialog from '#lib/components/FullScreenDialog.svelte';
	import Sheet from '#lib/components/Sheet.svelte';
	import { closeSheet, openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import {
		draftOf,
		draftProblem,
		loggedAs,
		nameProblem,
		normalizeName,
		type Exercise,
		type ExerciseDraft
	} from './exercises.js';
	import { keepDraft, takeKeptDraft } from './kept-draft.js';
	import { MUSCLE_GROUPS, muscleName, type MuscleKey } from './muscles.js';
	import { closeMatchTag, closeMatches } from './search.js';

	const LOGGED_AS_OPTIONS = [
		{ value: false, label: loggedAs(false) },
		{ value: true, label: loggedAs(true) }
	];

	let {
		draftName = '',
		exercises,
		editing,
		loggedAsFixed = false,
		onsave,
		onopen,
		growFrom,
		note
	}: {
		draftName?: string;
		exercises: readonly Exercise[];
		editing?: Exercise;
		loggedAsFixed?: boolean;
		onsave: (draft: ExerciseDraft, note: string) => Promise<string | undefined>;
		onopen?: (exercise: Exercise) => void;
		growFrom?: DOMRect;
		// PROTOTYPE: the Exercise Note. The field shows only when it is given.
		note?: string;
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
	// svelte-ignore state_referenced_locally
	let noteDraft = $state(back?.note ?? note ?? '');
	let primaryMuscle = $state<MuscleKey | undefined>(from.primaryMuscle);
	let secondaryMuscles = $state<MuscleKey[]>([...from.secondaryMuscles]);
	// svelte-ignore state_referenced_locally
	const title = editing ? 'Edit Exercise' : 'Add Exercise';
	let picking = $state<'primary' | 'secondary' | undefined>(undefined);
	let marked = $state<MuscleKey | undefined>();
	let ticked = $state<MuscleKey[]>([]);
	let tried = $state(back?.tried ?? false);
	let saved = false;
	let savedAgainst = $state.raw<readonly Exercise[]>();
	const others = $derived(savedAgainst ?? exercises);
	let failed = $state<string>();

	const draft = $derived({ name, primaryMuscle, secondaryMuscles, timed });
	const nameError = $derived(
		tried || normalizeName(name) ? nameProblem(name, others, editing) : undefined
	);
	const muscleError = $derived(tried && !primaryMuscle ? 'Pick a primary Muscle.' : undefined);
	const close = $derived(editing ? [] : closeMatches(others, name));

	function dirty(): boolean {
		return (
			!saved &&
			(noteDraft !== (note ?? '') ||
				name !== start.name ||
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
			tried,
			note: noteDraft
		});
	}

	function pick(which: 'primary' | 'secondary') {
		picking = which;
		marked = primaryMuscle;
		ticked = [...secondaryMuscles];
		void openSheet('exercise-muscles');
	}

	function choosePrimary(muscle: MuscleKey) {
		primaryMuscle = muscle;
		secondaryMuscles = secondaryMuscles.filter((other) => other !== muscle);
	}

	function confirm() {
		if (picking === 'secondary') secondaryMuscles = [...ticked];
		else if (marked) choosePrimary(marked);
		void closeSheet();
	}

	function radioKey(event: KeyboardEvent) {
		if (event.key !== 'Enter') return;
		event.preventDefault();
		confirm();
	}

	const TOUCHES = ['pointerdown', 'wheel', 'keydown'] as const;

	const centrePickedUntilTouched: Attachment<HTMLElement> = (list) => {
		const scroller = list.parentElement!;
		const centre = () => {
			const row = list.querySelector('input:checked')?.closest('label');
			if (!row) return;
			const top = list.previousElementSibling!.getBoundingClientRect().bottom;
			const bottom = scroller.getBoundingClientRect().bottom;
			const box = row.getBoundingClientRect();
			scroller.scrollTop += box.top + box.height / 2 - (top + bottom) / 2;
		};
		const observer = new ResizeObserver(centre);
		observer.observe(scroller);
		const sheet = list.closest('[role="dialog"]')!;
		const stop = () => {
			observer.disconnect();
			for (const type of TOUCHES) sheet.removeEventListener(type, stop, true);
		};
		for (const type of TOUCHES) sheet.addEventListener(type, stop, true);
		return stop;
	};

	function toggleSecondary(muscle: MuscleKey) {
		ticked = ticked.includes(muscle)
			? ticked.filter((other) => other !== muscle)
			: [...ticked, muscle];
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
		savedAgainst = exercises;
		const problem = await onsave(
			{ ...draft, secondaryMuscles: [...secondaryMuscles] },
			noteDraft.trim()
		);
		if (problem) {
			saved = false;
			savedAgainst = undefined;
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
	<form class="body" bind:this={form} novalidate onsubmit={(event) => event.preventDefault()}>
		<div class="field">
			<label class="label" for="exercise-name">Name <span aria-hidden="true">*</span></label>
			<input
				id="exercise-name"
				class="name"
				bind:value={name}
				placeholder="e.g. Belt Squat"
				autocomplete="off"
				enterkeyhint="done"
				onkeydown={(event) => {
					if (event.key === 'Enter') event.currentTarget.blur();
				}}
				required
				aria-invalid={!!nameError}
				aria-describedby={nameError ? 'exercise-name-error' : undefined}
				{@attach (element: HTMLInputElement) => {
					if (editing || back) return;
					return focusWhenOpen(element);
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
			<ButtonGroup label="Logged as" options={LOGGED_AS_OPTIONS} bind:value={timed} />
		{/if}

		<div class="rows">
			<div>
				<button
					type="button"
					class="pick"
					data-invalid={muscleError ? true : undefined}
					aria-describedby={muscleError ? 'exercise-muscle-error' : undefined}
					onclick={() => pick('primary')}
				>
					<span class="label">Primary Muscle <span aria-hidden="true">*</span></span>
					<span class="value" class:none={!primaryMuscle}>
						<span>{primaryMuscle ? muscleName(primaryMuscle) : 'Pick one'}</span>
						<span aria-hidden="true">›</span>
					</span>
				</button>
				{#if muscleError}
					<p class="warn row-warn" id="exercise-muscle-error" role="alert">{muscleError}</p>
				{/if}
			</div>
			<button type="button" class="pick" onclick={() => pick('secondary')}>
				<span class="label">Secondary Muscles</span>
				<span class="value" class:none={!secondaryMuscles.length}>
					<span>{secondaryMuscles.map(muscleName).join(' · ') || 'None'}</span>
					<span aria-hidden="true">›</span>
				</span>
			</button>
		</div>
		{#if note !== undefined}
			<div class="text-field">
				<label class="label" for="exercise-note">Exercise Note</label>
				<textarea
					id="exercise-note"
					class="note"
					rows="2"
					bind:value={noteDraft}
					enterkeyhint="enter"></textarea>
			</div>
		{/if}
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
	<Sheet label={picking === 'primary' ? 'Primary Muscle' : 'Secondary Muscles'}>
		<div class="head">
			<div class="label">
				{picking === 'primary' ? 'Primary Muscle' : 'Secondary Muscles'}
			</div>
			<button type="button" class="done state-layer" onclick={confirm}>Done</button>
		</div>
		<div
			class="list"
			role={picking === 'primary' ? 'radiogroup' : 'group'}
			{@attach centrePickedUntilTouched}
			aria-label={picking === 'primary' ? 'Primary Muscle' : 'Secondary Muscles'}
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
								checked={marked === muscle}
								onchange={() => (marked = muscle)}
								onkeydown={radioKey}
							/>
						</label>
					{:else}
						{@const off = primaryMuscle === muscle}
						{@const on = ticked.includes(muscle)}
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
		--support-gap: 4px;
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	input.name {
		font: 500 22px var(--font-ui);
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--muted);
		border-radius: var(--radius);
		padding: 12px;
	}
	input.name::placeholder {
		color: var(--muted);
	}
	input.name:focus {
		outline: none;
		border: 2px solid var(--accent);
		padding: 11px;
	}
	.text-field textarea.note {
		field-sizing: content;
		padding-block: 15px;
		max-height: calc(4lh + 32px);
		resize: none;
		font-size: 17px;
		line-height: 24px;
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
	.pick {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 12px;
		width: 100%;
		padding: var(--row-pad) 0;
		text-align: right;
	}
	.rows {
		--row-pad: 14px;
	}
	.rows > * + * {
		border-top: 1px solid var(--line);
	}
	.row-warn {
		margin-top: calc(var(--support-gap) - var(--row-pad));
		padding-bottom: var(--row-pad);
		pointer-events: none;
	}
	.pick .label {
		flex: none;
	}
	.value {
		display: grid;
		grid-template-columns: 1fr auto;
		column-gap: 4px;
	}
	.none {
		color: var(--muted);
	}
	.head {
		position: sticky;
		top: 0;
		z-index: 1;
		display: flex;
		align-items: center;
		justify-content: space-between;
		min-height: 48px;
		background: var(--raised);
	}
	.done {
		min-width: 48px;
		min-height: 48px;
		padding: 0 12px;
		border-radius: var(--radius);
		color: var(--accent);
		font: 500 14px var(--font-ui);
	}
	.done:focus-visible {
		outline-offset: -2px;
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
	.m:has(input:focus-visible) {
		outline: 2px solid var(--accent);
		outline-offset: -2px;
	}
	.m input:focus-visible {
		outline: none;
	}
	.m:has(input[type='radio']) {
		scroll-margin-top: 48px;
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
	.field .warn {
		margin-top: calc(var(--support-gap) - 6px);
	}
	input.name[aria-invalid='true'] {
		border-color: var(--danger);
	}
	input.name[aria-invalid='true']:focus {
		border-width: 2px;
	}
	.hint {
		margin: 0;
		font-size: 13px;
		color: var(--muted);
	}
</style>
