<!--
	The add and edit sheet: a name, Logged as, a required primary Muscle and optional
	secondary Muscles. A name another Exercise already has blocks saving. When adding,
	"Already have it?" shows close matches as the name is typed; it warns but never blocks.
	When editing, the sheet starts from the stored name: an Exercise shown as "Name (2)" starts
	as "Name", with the clash message, so the Owner must rename it before saving.
	When editing an Exercise with logged Sets, Logged as is fixed and not shown. Each Muscle
	row opens a list of Muscles, grouped by Muscle Group, inside the sheet.
-->
<script lang="ts">
	import Sheet from '#lib/components/Sheet.svelte';
	import {
		draftOf,
		draftProblem,
		NAME_TAKEN,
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
		onadd,
		onopen
	}: {
		/** The name typed in the field that opened the sheet. */
		draftName?: string;
		/** Every other shown Exercise, for the name check. */
		exercises: readonly Exercise[];
		/** The Exercise to edit. Without it, the sheet adds a new one. */
		editing?: Exercise;
		/** Hides Logged as: the Exercise being edited has logged Sets. */
		loggedAsFixed?: boolean;
		/** Saves the draft: adds the new Exercise, or edits `editing`. */
		onadd: (draft: ExerciseDraft) => Promise<void>;
		/** Opens a close match's page. Needed when adding. */
		onopen?: (exercise: Exercise) => void;
	} = $props();

	// The sheet copies its start values once; it is mounted anew each time it opens.
	// The stored name, not a "(2)" the safety rule shows, so a clash shows its message.
	// svelte-ignore state_referenced_locally
	let name = $state(editing ? draftOf(editing).name : draftName);
	// svelte-ignore state_referenced_locally
	let timed = $state(editing?.timed ?? false);
	// svelte-ignore state_referenced_locally
	let primaryMuscle = $state<MuscleKey | undefined>(editing?.primaryMuscle);
	// svelte-ignore state_referenced_locally
	let secondaryMuscles = $state<MuscleKey[]>([...(editing?.secondaryMuscles ?? [])]);
	// svelte-ignore state_referenced_locally
	const title = editing ? 'Edit Exercise' : 'New Exercise';
	let picking = $state<'primary' | 'secondary' | undefined>(undefined);
	let saving = $state(false);

	const draft = $derived({ name, primaryMuscle, secondaryMuscles, timed });
	const clash = $derived(!!sameName(name, exercises, editing));
	const ok = $derived(!draftProblem(draft, exercises, editing));
	// "Already have it?" only when adding.
	const close = $derived(editing ? [] : closeMatches(exercises, name));

	function tap(muscle: MuscleKey) {
		if (picking === 'primary') {
			primaryMuscle = primaryMuscle === muscle ? undefined : muscle;
			secondaryMuscles = secondaryMuscles.filter((other) => other !== muscle);
			picking = undefined;
		} else if (muscle !== primaryMuscle) {
			secondaryMuscles = secondaryMuscles.includes(muscle)
				? secondaryMuscles.filter((other) => other !== muscle)
				: [...secondaryMuscles, muscle];
		}
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (!ok || saving) return;
		saving = true;
		try {
			await onadd({ ...draft, secondaryMuscles: [...secondaryMuscles] });
		} finally {
			saving = false;
		}
	}
</script>

<Sheet label={title}>
	{#if picking}
		<div class="body">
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
			<button type="button" class="save" onclick={() => (picking = undefined)}>Done</button>
		</div>
	{:else}
		<form class="body" onsubmit={submit}>
			<div class="label">{title}</div>
			<input
				class="name"
				aria-label="Name"
				bind:value={name}
				placeholder="Name, e.g. Belt Squat"
				autocomplete="off"
				{@attach (element: HTMLInputElement) => {
					if (editing) return;
					const timer = setTimeout(() => element.focus(), 50);
					return () => clearTimeout(timer);
				}}
			/>

			{#if clash}
				<p class="warn">{NAME_TAKEN}</p>
			{/if}

			{#if close.length}
				<section class="close" aria-labelledby="already">
					<div class="label" id="already">Already have it?</div>
					{#each close as match (match.id)}
						<button type="button" onclick={() => onopen?.(match)}>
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
					<button
						type="button"
						class:on={timed}
						aria-pressed={timed}
						onclick={() => (timed = true)}
					>
						Seconds held
					</button>
				</div>
			{/if}

			<div class="rows">
				<button type="button" class="pick" onclick={() => (picking = 'primary')}>
					<span class="label">Primary muscle</span>
					<span class:need={!primaryMuscle}>
						{primaryMuscle ? muscleName(primaryMuscle) : 'Pick one'} ›
					</span>
				</button>
				<button type="button" class="pick" onclick={() => (picking = 'secondary')}>
					<span class="label">Secondary muscle(s)</span>
					<span class:none={!secondaryMuscles.length}>
						{secondaryMuscles.map(muscleName).join(', ') || 'None'} ›
					</span>
				</button>
			</div>

			<button class="save" disabled={!ok || saving}>{editing ? 'Save' : 'Add Exercise'}</button>
		</form>
	{/if}
</Sheet>

<style>
	.body {
		max-height: 78dvh;
		overflow-y: auto;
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
	.list {
		overflow-y: auto;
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
	.save {
		margin-top: 6px;
		padding: 14px;
		border-radius: var(--radius);
		background: var(--accent);
		color: var(--accent-ink);
		font-weight: 700;
	}
	.save:disabled {
		background: var(--surface);
		color: var(--dim);
	}
</style>
