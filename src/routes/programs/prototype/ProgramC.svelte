<!--
	PROTOTYPE (issue #12) variant C, "Tabs + plan grid + edit sheet": the Program page shows
	one Workout Day at a time, picked by tabs. The day is a compact grid like a printed plan
	(A, B1, B2…). Tap a row to edit it in the same sheet as variant A. "Days…" opens a sheet
	for the Rotation.
-->
<script lang="ts">
	import Sheet from '#lib/components/Sheet.svelte';
	import { closeSheet, openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import ExercisePicker from './ExercisePicker.svelte';
	import PrescriptionSheet from './PrescriptionSheet.svelte';
	import ProgramActions from './ProgramActions.svelte';
	import ProgramHeader from './ProgramHeader.svelte';
	import { addDay, exercise, labels, move, shapeChange, type Program } from './data.svelte.js';

	let { prog }: { prog: Program } = $props();

	let tab = $state(0);
	const day = $derived(prog.days[Math.min(tab, prog.days.length - 1)]);
	const letters = $derived(day ? labels(day) : []);

	let editing = $state(0);
	function edit(i: number) {
		editing = i;
		void openSheet('proto-presc');
	}

	function switchTab(i: number) {
		tab = i;
	}
</script>

<main>
	<ProgramHeader {prog} />

	<div class="tabs">
		{#each prog.days as d, i (d.id)}
			<button class:on={i === tab} onclick={() => switchTab(i)}>
				<span class="tn">{i + 1}</span>{d.name}
			</button>
		{/each}
		<button class="more" onclick={() => openSheet('proto-days')}>Days…</button>
	</div>

	{#if day}
		<div class="grid head">
			<span></span><span>Exercise</span><span class="num">Sets</span><span class="num">
				Reps / s
			</span>
		</div>
		{#each day.items as item, i (item.id)}
			{@const ex = exercise(item.exerciseId)}
			{@const sameAsPrev = !!item.superset && day.items[i - 1]?.superset === item.superset}
			<button class="grid row" class:joined={sameAsPrev} onclick={() => edit(i)}>
				<span class="letter" class:ss={!!item.superset}>{letters[i]}</span>
				<span class="exname">
					{ex.name}
					{#if item.note}<span class="note">{item.note}</span>{/if}
				</span>
				<span class="num">{item.sets}</span>
				<span class="num">
					{item.low === item.high ? item.low : `${item.low}–${item.high}`}{ex.timed ? ' s' : ''}
				</span>
			</button>
		{/each}
		<button class="addex" onclick={() => openSheet('proto-pick')}>+ Add Exercise</button>
	{/if}

	<ProgramActions {prog} />
</main>

{#if openSheetName() === 'proto-pick' && day}
	<ExercisePicker {day} />
{/if}
{#if openSheetName() === 'proto-presc' && day?.items[editing]}
	<PrescriptionSheet {day} index={editing} onmove={(i) => (editing = i)} />
{/if}

{#if openSheetName() === 'proto-days'}
	<Sheet label="Workout Days">
		<div class="label">Rotation of {prog.name}</div>
		{#each prog.days as d, i (d.id)}
			<div class="dayrow">
				<span class="tn">{i + 1}</span>
				<input bind:value={d.name} />
				<button
					disabled={i === 0}
					onclick={() => shapeChange(prog, () => move(prog.days, i, i - 1))}
				>
					↑
				</button>
				<button
					disabled={i === prog.days.length - 1}
					onclick={() => shapeChange(prog, () => move(prog.days, i, i + 1))}
				>
					↓
				</button>
				<button class="danger" onclick={() => shapeChange(prog, () => prog.days.splice(i, 1))}>
					✕
				</button>
			</div>
		{/each}
		<button class="addday" onclick={() => shapeChange(prog, () => addDay(prog))}>
			+ Add Workout Day
		</button>
		<button class="donebtn" onclick={() => closeSheet()}>Done</button>
	</Sheet>
{/if}

<style>
	main {
		padding: 24px 16px 120px;
	}
	.tabs {
		display: flex;
		gap: 6px;
		overflow-x: auto;
		margin-bottom: 12px;
	}
	.tabs button {
		flex: none;
		padding: 8px 12px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		font-weight: 600;
	}
	.tabs button.on {
		background: var(--accent);
		color: var(--accent-ink);
		border-color: var(--accent);
	}
	.tn {
		font: 11px var(--font-num);
		opacity: 0.6;
		margin-right: 6px;
	}
	.more {
		color: var(--muted);
		font-weight: 400 !important;
	}
	.grid {
		display: grid;
		grid-template-columns: 28px 1fr 44px 96px;
		align-items: center;
		gap: 6px;
	}
	.head {
		font: 11px var(--font-num);
		color: var(--muted);
		text-transform: uppercase;
		padding: 4px 0;
		border-bottom: 1px solid var(--line);
	}
	.row {
		width: 100%;
		text-align: left;
		padding: 10px 0;
		border-top: 1px solid var(--line);
	}
	.row.joined {
		border-top: 1px dashed var(--line);
	}
	.letter {
		font: 13px var(--font-num);
		color: var(--muted);
		padding-left: 4px;
	}
	.letter.ss {
		color: var(--accent);
	}
	.exname {
		text-align: left;
		font-weight: 500;
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.note {
		font-size: 12px;
		color: var(--muted);
		font-weight: 400;
	}
	.num {
		font-family: var(--font-num);
		text-align: center;
	}
	.addex {
		width: 100%;
		text-align: left;
		padding: 12px 4px;
		color: var(--accent);
		border-top: 1px solid var(--line);
	}
	.danger {
		color: var(--danger);
	}
	input {
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		color: var(--ink);
		padding: 10px;
		font: inherit;
	}
	.dayrow {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 6px 0;
	}
	.dayrow input {
		flex: 1;
	}
	.dayrow button {
		width: 36px;
		height: 36px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
	}
	.dayrow button:disabled {
		color: var(--dim);
	}
	.addday {
		color: var(--accent);
		padding: 12px 0;
	}
	.donebtn {
		width: 100%;
		padding: 14px;
		background: var(--accent);
		color: var(--accent-ink);
		border-radius: var(--radius);
		font-weight: 600;
	}
</style>
