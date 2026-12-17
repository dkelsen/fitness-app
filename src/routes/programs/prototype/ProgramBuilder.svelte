<!--
	PROTOTYPE (issue #12), the Program builder: the Workout Days on top (DayBar, three looks),
	then the picked day as a compact grid like a printed plan (A, B1, B2…). Tap a row to edit
	it in a sheet. Drag ⠿ to reorder, swipe a row left to delete it, tap the link icon between
	two rows to join or split a Superset. "Edit" opens a sheet to rename, reorder and delete
	Workout Days. Deletes happen at once, with Undo in a snackbar. ⋮ by the name has the
	Program's actions.
-->
<script lang="ts">
	import { flip } from 'svelte/animate';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Sheet from '#lib/components/Sheet.svelte';
	import { closeSheet, openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import { dragRow } from './drag.js';
	import DayBar from './DayBar.svelte';
	import ExercisePicker from './ExercisePicker.svelte';
	import PrescriptionDialog from './PrescriptionDialog.svelte';
	import ProgramHeader from './ProgramHeader.svelte';
	import ProgramMenu from './ProgramMenu.svelte';
	import RenameForm from './RenameForm.svelte';
	import Snackbar from './Snackbar.svelte';
	import { showSnack } from './snackbar.svelte.js';
	import SwipeRow from './SwipeRow.svelte';
	import {
		addDay,
		exercise,
		labels,
		linkedToNext,
		locked,
		move,
		range,
		removeDay,
		removePrescription,
		settle,
		shapeChange,
		store,
		toggleLink,
		type Program,
		type Draft,
		type WorkoutDay
	} from './data.svelte.js';

	let { prog }: { prog: Program } = $props();

	let tab = $state(0);
	/** The Workout Day being renamed in the Workout Days sheet, if any. */
	let renaming = $state<WorkoutDay | null>(null);
	const day = $derived(prog.days[Math.min(tab, prog.days.length - 1)]);
	const letters = $derived(day ? labels(day) : []);

	let editing = $state(0);
	let swiped = $state<string | null>(null);
	let dragging = $state<string | null>(null);
	let list = $state<HTMLElement>();
	let dayList = $state<HTMLElement>();

	/** Deletes Exercise row i at once; Undo in the snackbar puts it back. */
	function deleteItem(i: number) {
		if (!day) return;
		swiped = null;
		const name = exercise(day.items[i].exerciseId).name;
		showSnack(`Deleted ${name}`, removePrescription(day, i));
	}

	function deleteDay(i: number) {
		shapeChange(prog, () => {
			removeDay(prog, i);
			tab = Math.min(tab, prog.days.length - 1);
		});
	}

	function openDays() {
		renaming = null;
		void openSheet('proto-days');
	}

	const programsHref = resolve('/programs');
	// eslint-disable-next-line svelte/no-navigation-without-resolve -- prototype
	const open = (path: string) => goto(path);

	/**
	 * The Prescription dialog edits a draft; it is shown while `drafting`. Back
	 * removes the dialog's history entry before anything can ask, so when Back leaves it
	 * with unsaved changes, it opens again with "Discard changes?" on top (Back from there,
	 * or "Keep editing", returns to the form).
	 */
	let draft = $state<Draft>({ sets: 0, low: 0, high: 0, note: '' });
	/** The dialog is open (or about to ask "Discard changes?" after Back). */
	let drafting = $state(false);
	let dialogShown = false;

	function edit(i: number) {
		editing = i;
		const p = day.items[i];
		draft = { sets: p.sets, low: p.low, high: p.high, note: p.note };
		drafting = true;
		void openSheet('proto-presc');
	}

	function dirty(): boolean {
		const p = day?.items[editing];
		if (!drafting || !p) return false;
		return (
			draft.sets !== p.sets || draft.low !== p.low || draft.high !== p.high || draft.note !== p.note
		);
	}

	$effect(() => {
		const s = openSheetName();
		if (s === 'proto-presc' || s === 'proto-discard') {
			dialogShown = true;
			return;
		}
		if (!dialogShown) return;
		dialogShown = false;
		if (!drafting) return;
		if (dirty()) void openSheet('proto-presc').then(() => openSheet('proto-discard'));
		else drafting = false;
	});

	function closeDialog() {
		if (dirty()) void openSheet('proto-discard');
		else void closeSheet();
	}

	async function discard() {
		drafting = false;
		await closeSheet();
		await closeSheet();
	}

	function saveDialog() {
		const p = day?.items[editing];
		if (p) {
			p.sets = draft.sets;
			p.low = draft.low;
			p.high = draft.high;
			p.note = draft.note;
		}
		drafting = false;
		void closeSheet();
	}

	function grab(e: PointerEvent, i: number) {
		if (!list || !day) return;
		swiped = null;
		dragging = day.items[i].id;
		const d = day;
		dragRow(
			e,
			i,
			list,
			(from, to) => move(d.items, from, to),
			(at) => {
				settle(d, at);
				dragging = null;
			}
		);
	}

	let draggingDay = $state<string | null>(null);
	function grabDay(e: PointerEvent, i: number) {
		if (locked(prog)) {
			e.preventDefault();
			shapeChange(prog, () => {});
			return;
		}
		if (!dayList) return;
		draggingDay = prog.days[i].id;
		const current = day?.id;
		dragRow(
			e,
			i,
			dayList,
			(from, to) => move(prog.days, from, to),
			() => {
				draggingDay = null;
				tab = Math.max(
					0,
					prog.days.findIndex((d) => d.id === current)
				);
			}
		);
	}
</script>

<main>
	<ProgramHeader {prog} onmenu={() => openSheet('proto-item')} />

	<DayBar {prog} bind:tab onedit={openDays} />

	{#if day}
		<div class="grid head">
			<span></span><span>Exercise</span><span class="num">Sets</span>
			<span class="num">Reps</span><span></span>
		</div>
		<div bind:this={list}>
			{#each day.items as item, i (item.id)}
				{@const ex = exercise(item.exerciseId)}
				<div class="item" animate:flip={{ duration: dragging === item.id ? 0 : 200 }}>
					{#if i > 0}
						<div class="gap">
							<button
								class="link"
								class:on={linkedToNext(day, i - 1)}
								aria-label={linkedToNext(day, i - 1)
									? 'Split the Superset here'
									: 'Superset these two'}
								onclick={() => toggleLink(day, i - 1)}
							>
								<svg
									viewBox="0 0 24 24"
									width="14"
									height="14"
									fill="none"
									stroke="currentColor"
									stroke-width="2.2"
									stroke-linecap="round"
									aria-hidden="true"
								>
									<path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1" /><path
										d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"
									/>
								</svg>
							</button>
						</div>
					{/if}
					<SwipeRow
						id={item.id}
						bind:open={swiped}
						ontap={() => edit(i)}
						ondelete={() => deleteItem(i)}
					>
						<div class="grid row" class:ss={!!item.superset} class:lifted={dragging === item.id}>
							<span class="letter">{letters[i]}</span>
							<span class="exname">
								{ex.name}
								{#if item.note}<span class="note">{item.note}</span>{/if}
							</span>
							<span class="num">{item.sets}</span>
							<span class="num">{range(item)}</span>
							<span
								class="grip"
								role="button"
								tabindex="-1"
								aria-label="Drag to reorder"
								onpointerdown={(e) => grab(e, i)}
								onclick={(e) => e.stopPropagation()}
								onkeydown={(e) => e.stopPropagation()}
							>
								⠿
							</span>
						</div>
					</SwipeRow>
				</div>
			{/each}
		</div>
		<button class="addex" onclick={() => openSheet('proto-pick')}>+ Add Exercise</button>
		{#if day.items.length > 1}
			<p class="hint">
				Drag ⠿ to reorder. Swipe a row left to show Delete, or all the way left to delete it. Tap
				the link between two Exercises to make them a Superset.
			</p>
		{/if}
	{/if}

	<button
		class="proto-toggle"
		onclick={() => (store.cycleProgramId = locked(prog) ? null : prog.id)}
	>
		PROTOTYPE: {locked(prog) ? 'end the Cycle' : 'start a Cycle on this Program'}
	</button>
</main>

<Snackbar />
{#if openSheetName() === 'proto-item'}
	<ProgramMenu
		{prog}
		onduplicated={(copy: Program) => open(`${programsHref}/${copy.id}`)}
		onremoved={() => open(programsHref)}
	/>
{/if}

{#if openSheetName() === 'proto-pick' && day}
	<ExercisePicker {day} />
{/if}
{#if drafting && day?.items[editing]}
	<PrescriptionDialog
		{day}
		index={editing}
		bind:draft
		confirming={openSheetName() === 'proto-discard'}
		onclose={closeDialog}
		onsave={saveDialog}
		onkeep={() => closeSheet()}
		ondiscard={discard}
		ondelete={async () => {
			drafting = false;
			await closeSheet();
			deleteItem(editing);
		}}
	/>
{/if}

{#if openSheetName() === 'proto-days'}
	<Sheet label="Workout Days">
		{#if renaming}
			{@const d = renaming}
			<RenameForm
				title="Rename Workout Day"
				label="Workout Day name"
				value={d.name}
				onback={() => (renaming = null)}
				oncancel={() => closeSheet()}
				onrename={(name: string) => {
					d.name = name;
					renaming = null;
				}}
			/>
		{:else}
			<div class="label">Workout Days of {prog.name}</div>
			<div bind:this={dayList}>
				{#each prog.days as d, i (d.id)}
					<div
						class="dayrow"
						data-row
						class:lifted={draggingDay === d.id}
						animate:flip={{ duration: draggingDay === d.id ? 0 : 200 }}
					>
						<button class="dname" onclick={() => (renaming = d)}>
							<span class="tn">{i + 1}</span>{d.name}
							<span class="sub">{d.items.length} Exercises · tap to rename</span>
						</button>
						<button class="x" aria-label="Delete {d.name}" onclick={() => deleteDay(i)}>
							<svg
								viewBox="0 0 24 24"
								width="20"
								height="20"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
								stroke-linecap="round"
								stroke-linejoin="round"
								aria-hidden="true"
							>
								<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
							</svg>
						</button>
						<span
							class="grip"
							role="button"
							tabindex="-1"
							aria-label="Drag to reorder"
							onpointerdown={(e) => grabDay(e, i)}
						>
							⠿
						</span>
					</div>
				{/each}
			</div>
			<button class="addday" onclick={() => shapeChange(prog, () => addDay(prog))}>
				+ Add Workout Day
			</button>
		{/if}
	</Sheet>
{/if}

<style>
	main {
		padding: 24px 16px;
	}
	.tn {
		font: 11px var(--font-num);
		opacity: 0.6;
		margin-right: 6px;
	}
	.grid {
		display: grid;
		grid-template-columns: 30px 1fr 36px 74px 36px;
		align-items: center;
		gap: 4px;
	}
	.head .num {
		font: 11px var(--font-num);
	}
	.head {
		font: 11px var(--font-num);
		color: var(--muted);
		text-transform: uppercase;
		padding: 4px 0;
		border-bottom: 1px solid var(--line);
	}
	.row {
		min-height: 52px;
		padding: 8px 0;
		border-left: 2px solid transparent;
	}
	.row.ss {
		border-left-color: var(--accent);
	}
	.row.lifted,
	.dayrow.lifted {
		background: var(--raised);
	}
	.letter {
		font: 13px var(--font-num);
		color: var(--muted);
		padding-left: 6px;
	}
	.ss .letter {
		color: var(--accent);
	}
	.exname {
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
		font: 15px var(--font-num);
		text-align: center;
	}
	.grip {
		display: grid;
		place-items: center;
		align-self: stretch;
		font-size: 18px;
		color: var(--muted);
		touch-action: none;
		cursor: grab;
	}
	/* The ⛓ sits on the line between two rows, in the letter column. */
	.gap {
		position: relative;
		height: 1px;
		background: var(--line);
		z-index: 2;
	}
	.link {
		position: absolute;
		left: 2px;
		top: -14px;
		width: 28px;
		height: 28px;
		border-radius: 50%;
		background: var(--bg);
		border: 1px solid var(--line);
		font-size: 12px;
		color: var(--dim);
		display: grid;
		place-items: center;
	}
	/* 28px to see, 48px to tap. */
	.link::before {
		content: '';
		position: absolute;
		inset: -10px;
	}
	.link.on {
		border-color: var(--accent);
		color: var(--accent);
	}
	.addex {
		width: 100%;
		text-align: left;
		min-height: 48px;
		padding: 0 4px;
		color: var(--accent);
		border-top: 1px solid var(--line);
	}
	.hint {
		font-size: 12px;
		color: var(--muted);
		margin: 0 4px;
	}
	.dayrow {
		display: flex;
		align-items: center;
		gap: 4px;
		padding: 4px 0;
		background: var(--raised);
	}
	.dname {
		flex: 1;
		min-width: 0;
		min-height: 48px;
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: 0;
		text-align: left;
		font-size: 17px;
		font-weight: 500;
	}
	.sub {
		flex-basis: 100%;
		font-size: 12px;
		color: var(--muted);
		font-weight: 400;
	}
	.dayrow .x {
		width: 48px;
		height: 48px;
		display: grid;
		place-items: center;
		color: var(--danger);
	}
	.dayrow .grip {
		width: 48px;
		height: 48px;
	}
	.proto-toggle {
		display: block;
		margin: 24px auto 0;
		font: 11px var(--font-num);
		border: 1px dashed var(--dim);
		color: var(--muted);
		min-height: 48px;
		padding: 0 12px;
		border-radius: var(--radius);
	}
	button:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	.addday {
		color: var(--accent);
		min-height: 48px;
	}
</style>
