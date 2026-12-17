<!--
	PROTOTYPE (issue #12): edit one Prescription in a full-screen dialog (M3: a form with
	keyboard input that saves on a button is a full-screen dialog on a phone). ✕ at the top
	left, the Exercise name as the title, Save at the top right. Save is never disabled: it
	shows errors under the fields instead. The fields edit a draft; nothing changes until
	Save. ✕ or Back with unsaved changes asks "Discard changes?" first (ProgramBuilder
	handles Back, see its draft).
	The numbers read like the plan, "3 × 8–12": Sets, then the two ends of the Rep Range
	(or the Time Range in seconds, in steps of 5). Each is a number field you can type into.
	Delete here is the tap alternative to the swipe on the grid: it deletes at once, with
	Undo in the snackbar. Order and Supersets live on the grid.
-->
<script lang="ts">
	import NumberField from './NumberField.svelte';
	import { exercise, type Draft, type WorkoutDay } from './data.svelte.js';

	let {
		day,
		index,
		draft = $bindable(),
		confirming,
		onclose,
		onsave,
		onkeep,
		ondiscard,
		ondelete
	}: {
		day: WorkoutDay;
		index: number;
		/** The values being edited (a $state object owned by the caller). */
		draft: Draft;
		/** "Discard changes?" is showing. */
		confirming: boolean;
		onclose: () => void;
		onsave: () => void;
		onkeep: () => void;
		ondiscard: () => void;
		ondelete: () => void;
	} = $props();

	const item = $derived(day.items[index]);
	const ex = $derived(exercise(item.exerciseId));
	const step = $derived(ex.timed ? 5 : 1);
	const max = $derived(ex.timed ? 600 : 100);
	const unit = $derived(ex.timed ? 'Time' : 'Reps');

	let errors = $state<{ sets?: string; range?: string }>({});

	/** Keeps from ≤ to: raising "from" past "to" raises both, and the other way round. */
	function setLow(n: number) {
		draft.low = n;
		if (draft.high < n) draft.high = n;
	}
	function setHigh(n: number) {
		draft.high = n;
		if (draft.low > n) draft.low = n;
	}

	/** Shows every error at once, under its field; saves only when there are none. */
	function save() {
		const e: typeof errors = {};
		if (!(draft.sets >= 1 && draft.sets <= 10)) e.sets = 'Sets must be 1 to 10.';
		if (!(draft.low >= 1 && draft.high <= max && draft.low <= draft.high))
			e.range = `${unit} from must be 1 or more and not more than ${unit.toLowerCase()} to.`;
		errors = e;
		if (!e.sets && !e.range) onsave();
	}

	const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
	const id = $props.id();
</script>

<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="{id}-title">
	<header>
		<button class="icon" aria-label="Close" onclick={onclose}>✕</button>
		<h2 id="{id}-title">{ex.name}</h2>
		<button class="save" onclick={save}>Save</button>
	</header>
	<div class="body">
		<div class="label">{ex.timed ? 'Timed · ' : ''}{ex.muscle}</div>

		<div class="dose">
			<NumberField
				label="Sets"
				suffix="sets"
				value={draft.sets}
				set={(n: number) => (draft.sets = n)}
				max={10}
			/>
			<span class="sep">×</span>
			<NumberField
				label="{unit} from"
				suffix={ex.timed ? 's' : 'reps'}
				value={draft.low}
				set={setLow}
				{step}
				{max}
			/>
			<span class="sep">–</span>
			<NumberField
				label="{unit} to"
				suffix={ex.timed ? 's' : 'reps'}
				value={draft.high}
				set={setHigh}
				{step}
				{max}
			/>
		</div>
		{#if errors.sets}<p class="err" role="alert">{errors.sets}</p>{/if}
		{#if errors.range}<p class="err" role="alert">{errors.range}</p>{/if}
		{#if ex.timed && draft.high >= 60}
			<p class="clock">{clock(draft.low)}–{clock(draft.high)} min</p>
		{/if}

		<label class="note">
			<span class="label">Prescription Note</span>
			<input placeholder="e.g. pause at the bottom" bind:value={draft.note} />
		</label>

		<div class="actions">
			<button class="del" onclick={ondelete}>Delete from {day.name}</button>
		</div>
	</div>
</div>

{#if confirming}
	<button class="scrim" aria-label="Keep editing" tabindex="-1" onclick={onkeep}></button>
	<div class="confirm" role="alertdialog" aria-modal="true" aria-labelledby="{id}-ask">
		<h3 id="{id}-ask">Discard changes?</h3>
		<p>Your changes to {ex.name} will not be saved.</p>
		<div class="buttons">
			<button onclick={onkeep}>Keep editing</button>
			<button class="danger" onclick={ondiscard}>Discard</button>
		</div>
	</div>
{/if}

<style>
	/* Above the keyboard or a bottom toolbar (--vv-bottom, from #lib/viewport); the body
	   scrolls, so a focused field stays in sight. */
	.dialog {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		bottom: var(--vv-bottom, 0px);
		z-index: 12;
		display: flex;
		flex-direction: column;
		background: var(--bg);
		animation: up 0.18s ease-out;
		overscroll-behavior: contain;
	}
	header {
		flex: none;
		display: flex;
		align-items: center;
		gap: 4px;
		min-height: 64px;
		padding: 8px 8px 8px 4px;
		border-bottom: 1px solid var(--line);
	}
	h2 {
		flex: 1;
		min-width: 0;
		margin: 0;
		font-size: 20px;
		font-weight: 700;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	header button {
		min-width: 48px;
		min-height: 48px;
	}
	.icon {
		font-size: 20px;
	}
	.save {
		padding: 0 16px;
		border-radius: var(--radius);
		color: var(--accent);
		font-weight: 700;
	}
	.body {
		flex: 1;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 16px 20px 32px;
	}
	.dose {
		display: grid;
		grid-template-columns: auto auto auto auto auto;
		column-gap: 8px;
		justify-content: center;
		align-items: center;
		padding: 12px 0 16px;
	}
	.sep {
		font: 22px var(--font-num);
		color: var(--muted);
		padding-top: 18px;
	}
	.err {
		margin: -8px 0 12px;
		text-align: center;
		font-size: 13px;
		color: var(--danger);
	}
	.clock {
		margin: -8px 0 12px;
		text-align: center;
		font: 12px var(--font-num);
		color: var(--muted);
	}
	.actions {
		display: flex;
		justify-content: flex-end;
		padding-top: 8px;
	}
	.del {
		min-height: 48px;
		padding: 0 12px;
		margin-right: -12px;
		color: var(--danger);
		font-weight: 500;
	}
	input {
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		color: var(--ink);
		padding: 10px;
		font: 16px var(--font-ui);
	}
	.note {
		display: flex;
		flex-direction: column;
		gap: 6px;
		padding: 12px 0 4px;
		border-top: 1px solid var(--line);
	}
	/* The basic dialog: a box in the middle, two actions, the confirm at the right edge. */
	.scrim {
		position: fixed;
		inset: 0;
		z-index: 13;
		background: #000a;
		animation: fade 0.15s;
	}
	.confirm {
		position: fixed;
		z-index: 14;
		left: 50%;
		top: calc(var(--vv-height, 100dvh) / 2);
		transform: translate(-50%, -50%);
		width: min(320px, calc(100vw - 48px));
		padding: 24px 24px 12px;
		border-radius: 20px;
		background: var(--raised);
		animation: fade 0.15s;
	}
	h3 {
		margin: 0 0 12px;
		font-size: 22px;
	}
	.confirm p {
		margin: 0 0 16px;
		color: var(--muted);
	}
	.buttons {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
		margin-right: -12px;
	}
	.buttons button {
		min-height: 48px;
		padding: 0 12px;
		color: var(--accent);
		font-weight: 600;
	}
	.buttons .danger {
		color: var(--danger);
	}
	@keyframes up {
		from {
			transform: translateY(100%);
		}
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
</style>
