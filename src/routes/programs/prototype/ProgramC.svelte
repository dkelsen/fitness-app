<!--
	PROTOTYPE (issue #12) variant C, "Plan grid + keypad": the Program page shows one Workout
	Day at a time, picked by tabs. The day is a compact grid like a printed plan
	(A, B1, B2…). Tap a number to type it on a keypad docked at the thumb; Next walks
	Sets → from → to → next row. Tap a row's name to select rows; the action bar then offers
	Superset, move, note and remove. "Days…" opens a sheet for the Rotation.
-->
<script lang="ts">
	import Sheet from '#lib/components/Sheet.svelte';
	import { closeSheet, openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import ExercisePicker from './ExercisePicker.svelte';
	import ProgramActions from './ProgramActions.svelte';
	import ProgramHeader from './ProgramHeader.svelte';
	import {
		addDay,
		addPrescription,
		exercise,
		labels,
		move,
		newId,
		removePrescription,
		shapeChange,
		tidy,
		type Program
	} from './data.svelte.js';

	let { prog }: { prog: Program } = $props();

	let tab = $state(0);
	const day = $derived(prog.days[Math.min(tab, prog.days.length - 1)]);
	const letters = $derived(day ? labels(day) : []);

	type Field = 'sets' | 'low' | 'high';
	let cell = $state<{ row: number; field: Field } | null>(null);
	let fresh = $state(true);
	let selected = $state<number[]>([]);

	function tapCell(row: number, field: Field) {
		selected = [];
		cell = { row, field };
		fresh = true;
	}
	function key(k: string) {
		if (!cell || !day) return;
		const item = day.items[cell.row];
		if (k === '⌫') {
			item[cell.field] = Math.floor(item[cell.field] / 10);
			fresh = false;
			return;
		}
		if (k === 'next') {
			const order: Field[] = ['sets', 'low', 'high'];
			const i = order.indexOf(cell.field);
			if (i < 2) cell = { row: cell.row, field: order[i + 1] };
			else if (cell.row < day.items.length - 1) cell = { row: cell.row + 1, field: 'sets' };
			else cell = null;
			fresh = true;
			return;
		}
		const n = Number(k);
		item[cell.field] = fresh ? n : Math.min(999, item[cell.field] * 10 + n);
		fresh = false;
		if (cell.field === 'low' && item.high < item.low) item.high = item.low;
	}

	function select(i: number) {
		cell = null;
		selected = selected.includes(i) ? selected.filter((x) => x !== i) : [...selected, i].sort();
	}
	const consecutive = $derived(
		selected.length > 1 && selected.every((x, k) => k === 0 || x === selected[k - 1] + 1)
	);
	const grouped = $derived(
		!!day && selected.length > 0 && selected.every((i) => day.items[i]?.superset)
	);
	function superset() {
		const id = newId();
		for (const i of selected) day.items[i].superset = id;
		tidy(day);
		selected = [];
	}
	function ungroup() {
		for (const i of selected) day.items[i].superset = null;
		tidy(day);
		selected = [];
	}
	function shift(step: number) {
		const i = selected[0];
		move(day.items, i, i + step);
		tidy(day);
		selected = [Math.max(0, Math.min(day.items.length - 1, i + step))];
	}
	function remove() {
		for (const i of [...selected].reverse()) removePrescription(day, i);
		selected = [];
	}
	function switchTab(i: number) {
		tab = i;
		cell = null;
		selected = [];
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
			<div class="grid row" class:sel={selected.includes(i)} class:joined={sameAsPrev}>
				<span class="letter" class:ss={!!item.superset}>{letters[i]}</span>
				<button class="exname" onclick={() => select(i)}>
					{ex.name}
					{#if item.note}<span class="note">{item.note}</span>{/if}
				</button>
				<button
					class="num cellbtn"
					class:active={cell?.row === i && cell.field === 'sets'}
					onclick={() => tapCell(i, 'sets')}
				>
					{item.sets}
				</button>
				<span class="num rng">
					<button
						class="cellbtn"
						class:active={cell?.row === i && cell.field === 'low'}
						onclick={() => tapCell(i, 'low')}
					>
						{item.low}
					</button>–<button
						class="cellbtn"
						class:active={cell?.row === i && cell.field === 'high'}
						onclick={() => tapCell(i, 'high')}
					>
						{item.high}
					</button>{ex.timed ? 's' : ''}
				</span>
			</div>
		{/each}
		<button class="addex" onclick={() => openSheet('proto-pick')}>+ Add Exercise</button>
	{/if}

	<ProgramActions {prog} />
</main>

{#if cell}
	<div class="dock keypad">
		{#each ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0'] as k (k)}
			<button onclick={() => key(k)}>{k}</button>
		{/each}
		<button class="next" onclick={() => key('next')}>Next</button>
	</div>
{:else if selected.length}
	<div class="dock actions">
		{#if selected.length === 1}
			<input
				class="noteinput"
				placeholder="Prescription Note…"
				bind:value={day.items[selected[0]].note}
			/>
		{/if}
		<div class="btns">
			{#if grouped}
				<button onclick={ungroup}>Ungroup</button>
			{:else}
				<button disabled={!consecutive} onclick={superset}>⛓ Superset</button>
			{/if}
			<button disabled={selected.length !== 1} onclick={() => shift(-1)}>↑</button>
			<button disabled={selected.length !== 1} onclick={() => shift(1)}>↓</button>
			<button class="danger" onclick={remove}>Remove</button>
			<button onclick={() => (selected = [])}>✕</button>
		</div>
	</div>
{/if}

{#if openSheetName() === 'proto-pick' && day}
	<ExercisePicker dayName={day.name} onpick={(id) => addPrescription(day, id)} />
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
		padding: 24px 16px 260px;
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
		padding: 6px 0;
		border-top: 1px solid var(--line);
	}
	.row.joined {
		border-top: 1px dashed var(--line);
	}
	.row.sel {
		background: var(--raised);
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
	.rng {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 2px;
		color: var(--muted);
	}
	.cellbtn {
		font: 15px var(--font-num);
		color: var(--ink);
		padding: 6px 4px;
		min-width: 28px;
		border-radius: 4px;
	}
	.cellbtn.active {
		background: var(--accent);
		color: var(--accent-ink);
	}
	.addex {
		width: 100%;
		text-align: left;
		padding: 12px 4px;
		color: var(--accent);
		border-top: 1px solid var(--line);
	}
	.dock {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 76px;
		background: var(--raised);
		border-top: 1px solid var(--line);
		padding: 8px;
		z-index: 5;
	}
	.keypad {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 6px;
	}
	.keypad button {
		padding: 12px;
		font: 20px var(--font-num);
		border-radius: var(--radius);
		background: var(--surface);
	}
	.keypad .next {
		background: var(--accent);
		color: var(--accent-ink);
		font-family: var(--font-ui);
		font-weight: 600;
	}
	.actions .btns {
		display: flex;
		gap: 6px;
	}
	.actions .btns button {
		flex: 1;
		padding: 12px 6px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		font-size: 14px;
	}
	.actions button:disabled {
		color: var(--dim);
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
	.noteinput {
		width: 100%;
		margin-bottom: 6px;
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
