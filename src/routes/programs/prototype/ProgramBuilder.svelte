<!--
	PROTOTYPE (issue #12), the Program builder: the Workout Days on top (DayBar, three looks),
	then the picked day as a compact grid like a printed plan (A, B1, B2…). Tap a row to edit
	it in a sheet. Drag ⠿ to reorder, swipe a row left to delete it, tap the link icon between
	two rows to join or split a Superset. "Edit" opens a sheet to rename, reorder and delete
	Workout Days; deleting one asks first.
-->
<script lang="ts">
	import { flip } from 'svelte/animate';
	import Sheet from '#lib/components/Sheet.svelte';
	import { openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import { dragRow } from './drag.js';
	import DayBar from './DayBar.svelte';
	import ExercisePicker from './ExercisePicker.svelte';
	import PrescriptionSheet from './PrescriptionSheet.svelte';
	import LockMessage from './LockMessage.svelte';
	import ProgramHeader from './ProgramHeader.svelte';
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
		toggleLink,
		type Program
	} from './data.svelte.js';

	let { prog }: { prog: Program } = $props();

	let tab = $state(0);
	let confirming = $state<string | null>(null);
	const day = $derived(prog.days[Math.min(tab, prog.days.length - 1)]);
	const letters = $derived(day ? labels(day) : []);

	let editing = $state(0);
	let swiped = $state<string | null>(null);
	let dragging = $state<string | null>(null);
	let list = $state<HTMLElement>();
	let dayList = $state<HTMLElement>();

	function edit(i: number) {
		editing = i;
		void openSheet('proto-presc');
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
	<ProgramHeader {prog} />

	<DayBar {prog} bind:tab onedit={() => openSheet('proto-days')} />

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
						ondelete={() => {
							swiped = null;
							removePrescription(day, i);
						}}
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
				Drag ⠿ to reorder. Swipe a row left to delete it. Tap the link between two Exercises to make
				them a Superset.
			</p>
		{/if}
	{/if}
</main>

<LockMessage />

{#if openSheetName() === 'proto-pick' && day}
	<ExercisePicker {day} />
{/if}
{#if openSheetName() === 'proto-presc' && day?.items[editing]}
	<PrescriptionSheet {day} index={editing} />
{/if}

{#if openSheetName() === 'proto-days'}
	<Sheet label="Workout Days">
		<div class="label">Workout Days of {prog.name}</div>
		<div bind:this={dayList}>
			{#each prog.days as d, i (d.id)}
				<div
					class="dayrow"
					data-row
					class:lifted={draggingDay === d.id}
					animate:flip={{ duration: draggingDay === d.id ? 0 : 200 }}
				>
					{#if confirming === d.id}
						<span class="ask">Delete {d.name} and its {d.items.length} Exercises?</span>
						<button class="no" onclick={() => (confirming = null)}>Cancel</button>
						<button
							class="yes"
							onclick={() => {
								confirming = null;
								removeDay(prog, i);
								tab = Math.min(tab, prog.days.length - 1);
							}}
						>
							Delete
						</button>
					{:else}
						<span class="tn">{i + 1}</span>
						<input bind:value={d.name} />
						<button
							class="x"
							aria-label="Delete {d.name}"
							onclick={() => shapeChange(prog, () => (confirming = d.id))}
						>
							✕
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
					{/if}
				</div>
			{/each}
		</div>
		<button class="addday" onclick={() => shapeChange(prog, () => addDay(prog))}>
			+ Add Workout Day
		</button>
	</Sheet>
{/if}

<style>
	main {
		padding: 24px 16px 120px;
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
		box-shadow: 0 6px 20px rgb(0 0 0 / 0.5);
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
	.link.on {
		border-color: var(--accent);
		color: var(--accent);
	}
	.addex {
		width: 100%;
		text-align: left;
		padding: 12px 4px;
		color: var(--accent);
		border-top: 1px solid var(--line);
	}
	.hint {
		font-size: 12px;
		color: var(--muted);
		margin: 0 4px;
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
		background: var(--raised);
	}
	.dayrow input {
		flex: 1;
	}
	.dayrow .x {
		width: 36px;
		height: 36px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		color: var(--danger);
	}
	.dayrow .grip {
		width: 36px;
		height: 36px;
	}
	.ask {
		flex: 1;
		font-size: 14px;
		min-height: 36px;
		display: flex;
		align-items: center;
	}
	.no,
	.yes {
		padding: 8px 10px;
		border-radius: var(--radius);
		border: 1px solid var(--line);
		font-size: 14px;
	}
	.yes {
		background: var(--danger);
		border-color: var(--danger);
		font-weight: 600;
	}
	.addday {
		color: var(--accent);
		padding: 12px 0;
	}
</style>
