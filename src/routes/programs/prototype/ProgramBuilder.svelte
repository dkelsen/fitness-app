<!--
	PROTOTYPE (issue #12), the Program builder: one Program's page.
	- The app bar: ←, the Program's name with "Program" under it, then Edit (the full-screen
	  dialog: name, Workout Days per week) and the Program's one remove action (Delete,
	  Archive or Restore), as on an Exercise's page. Under it, the Program's facts in the
	  words of its row on Programs.
	- Under it, the Workout Days as tabs that scroll sideways, and + to add one. Each Workout
	  Day has a ⋮ menu: Rename, Move left, Move right, Delete.
	- The chosen Workout Day as rows that read like a printed plan (A, B1, B2…). A tap edits a
	  Prescription in a full-screen dialog. Drag ⠿ to reorder; swipe a row left to delete it;
	  its ⋮ has Move up, Move down and Delete too. The link between two rows joins or splits a
	  Superset. "+ Add Exercise" is the last row.
	Tabs and swipeable rows share the page: the row wins, and a tap on a tab changes tabs
	(DESIGN.md interaction rule 7). While a Cycle runs, the Program's shape is locked: no
	adding, deleting or moving Workout Days, and no Workout Days per week. Inside a Workout Day
	all stays editable. An Archived Program can only be restored.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import { flip } from 'svelte/animate';
	import { exerciseCount } from '#lib/exercises/browse.js';
	import IconButton from '#lib/components/IconButton.svelte';
	import OverflowMenu, { type MenuItem } from '#lib/components/OverflowMenu.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import SwipeRow from '#lib/components/SwipeRow.svelte';
	import { ACTION_ICONS } from '#lib/exercises/item-action.js';
	import {
		closeSheet,
		closeSheetsFrom,
		isSheetOpen,
		openSheet
	} from '#lib/navigation/navigation.js';
	import { dragRow } from './drag.js';
	import ExercisePicker from './ExercisePicker.svelte';
	import NameDialog from './NameDialog.svelte';
	import PrescriptionDialog from './PrescriptionDialog.svelte';
	import ProgramDialog from './ProgramDialog.svelte';
	import {
		ACTION_LABEL,
		addDay,
		addPrescription,
		daysLine,
		exercise,
		labels,
		linkedToNext,
		locked,
		move,
		programAction,
		range,
		removeDay,
		removePrescription,
		runProgramAction,
		setPerWeek,
		settle,
		snack,
		store,
		toggleLink,
		type Draft,
		type Program,
		type ProgramDraft,
		type WorkoutDay
	} from './data.svelte.js';

	let { prog }: { prog: Program } = $props();

	let tab = $state(0);
	const day = $derived(prog.days[Math.min(tab, prog.days.length - 1)]);
	const letters = $derived(day ? labels(day) : []);
	const isLocked = $derived(locked(prog));
	const readonly = $derived(prog.archived);
	const action = $derived(programAction(prog));

	const subtitle = $derived(prog.archived ? 'Archived Program' : 'Program');

	/* ---------- The Program: Edit and the remove action ---------- */

	let programStart = $state<ProgramDraft>({ name: '', perWeek: 1 });
	let programDraft = $state<ProgramDraft>({ name: '', perWeek: 1 });

	function editProgram() {
		programStart = { name: prog.name, perWeek: prog.perWeek };
		programDraft = { ...programStart };
		void openSheet('proto-program');
	}

	async function saveProgram(saved: ProgramDraft) {
		prog.name = saved.name;
		if (!isLocked) setPerWeek(prog, saved.perWeek);
		await closeSheet();
	}

	function removeProgram() {
		const kind = action;
		if (runProgramAction(prog) && kind === 'delete') history.back();
	}

	/* ---------- Workout Days ---------- */

	/** What the name dialog does on its verb: rename a Workout Day, or add one. */
	let naming = $state<{
		headline: string;
		verb: string;
		value: string;
		done: (name: string) => void;
	}>();

	function startAddingDay() {
		naming = {
			headline: 'New Workout Day',
			verb: 'Add',
			value: `Day ${prog.days.length + 1}`,
			done: (name) => {
				addDay(prog, name);
				tab = prog.days.length - 1;
			}
		};
		void openSheet('proto-name');
	}

	function startRenamingDay(target: WorkoutDay) {
		naming = {
			headline: 'Rename Workout Day',
			verb: 'Rename',
			value: target.name,
			done: (name) => (target.name = name)
		};
		void openSheet('proto-name');
	}

	function moveDay(by: number) {
		move(prog.days, tab, tab + by);
		tab += by;
	}

	function deleteDay() {
		removeDay(prog, tab);
		tab = Math.min(tab, prog.days.length - 1);
	}

	/** The chosen Workout Day's ⋮ menu: only what can be done now. */
	function dayMenu(target: WorkoutDay): MenuItem[] {
		const out: MenuItem[] = [{ label: 'Rename', run: () => startRenamingDay(target) }];
		if (isLocked) return out;
		if (tab > 0) out.push({ label: 'Move left', run: () => moveDay(-1) });
		if (tab < prog.days.length - 1) out.push({ label: 'Move right', run: () => moveDay(1) });
		if (prog.days.length > 1) out.push({ label: 'Delete', danger: true, run: deleteDay });
		return out;
	}

	let tabList = $state<HTMLElement>();

	/** Arrow keys move between tabs (tabs-and-navigation-bar.md rule 17). */
	function tabKeys(event: KeyboardEvent) {
		const by = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
		if (!by) return;
		event.preventDefault();
		tab = (tab + by + prog.days.length) % prog.days.length;
		tabList?.querySelectorAll<HTMLElement>('[role=tab]')[tab]?.focus();
	}

	// The chosen tab scrolls into sight.
	$effect(() => {
		void tab;
		void prog.days.length;
		tabList
			?.querySelectorAll<HTMLElement>('[role=tab]')
			[tab]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
	});

	/* ---------- Prescriptions ---------- */

	let list = $state<HTMLElement>();
	let addRow = $state<HTMLButtonElement>();

	/** The picker's search text and ticks; they live through Back and "Discard changes?". */
	let picks = $state<{ query: string; ids: string[] }>({ query: '', ids: [] });

	function openPicker() {
		picks = { query: '', ids: [] };
		void openSheet('proto-pick');
	}

	/** Save in the picker: the ticked Exercises join the Workout Day, back in one step. */
	async function addPicked(ids: string[]) {
		await closeSheetsFrom('proto-pick');
		for (const id of ids) addPrescription(day, id);
		await tick();
		addRow?.scrollIntoView({ block: 'nearest' });
	}
	let dragging = $state<string | null>(null);

	function deleteItem(i: number): Promise<boolean> {
		if (!day) return Promise.resolve(false);
		const name = exercise(day.items[i].exerciseId).name;
		snack(`${name} deleted`, removePrescription(day, i));
		return Promise.resolve(true);
	}

	function moveItem(i: number, by: number) {
		if (!day) return;
		move(day.items, i, i + by);
		settle(day, i + by);
	}

	function itemMenu(i: number): MenuItem[] {
		const out: MenuItem[] = [];
		if (i > 0) out.push({ label: 'Move up', run: () => moveItem(i, -1) });
		if (day && i < day.items.length - 1)
			out.push({ label: 'Move down', run: () => moveItem(i, 1) });
		out.push({ label: 'Delete', danger: true, run: () => deleteItem(i) });
		return out;
	}

	function grab(event: PointerEvent, i: number) {
		if (!list || !day) return;
		dragging = day.items[i].id;
		const d = day;
		dragRow(
			event,
			i,
			list,
			(from, to) => move(d.items, from, to),
			(at) => {
				settle(d, at);
				dragging = null;
			}
		);
	}

	/** The Prescription being edited and its draft; the draft lives through Back. */
	let editingId = $state<string>();
	let draft = $state<Draft>({ sets: 0, low: 0, high: 0, note: '' });
	const editing = $derived(day?.items.find((item) => item.id === editingId));

	function edit(i: number) {
		const item = day.items[i];
		editingId = item.id;
		draft = { sets: item.sets, low: item.low, high: item.high, note: item.note };
		void openSheet('proto-presc');
	}

	async function savePrescription() {
		if (editing) Object.assign(editing, draft);
		await closeSheet();
	}
</script>

<Scaffold title={prog.name} {subtitle} back actions={!readonly || action ? actions : undefined}>
	<p class="facts">
		{#if isLocked}<span class="run">Cycle running ·</span>{/if}
		{daysLine(prog)}
	</p>
	<div class="tabs-row">
		<div class="tabs" role="tablist" aria-label="Workout Days" bind:this={tabList}>
			{#each prog.days as d, i (d.id)}
				<button
					role="tab"
					class:on={i === tab}
					aria-selected={i === tab}
					tabindex={i === tab ? 0 : -1}
					onclick={() => (tab = i)}
					onkeydown={tabKeys}
				>
					{d.name}
				</button>
			{/each}
		</div>
		{#if !readonly && !isLocked}
			<IconButton
				label="Add Workout Day"
				icon={{ d: 'M12 5v14M5 12h14' }}
				onclick={startAddingDay}
			/>
		{/if}
	</div>

	{#if day}
		<div class="dayhead" role="tabpanel" aria-label={day.name}>
			<p class="label">{exerciseCount(day.items.length)}</p>
			{#if !readonly}
				<OverflowMenu
					name={`row-menu:day-${day.id}`}
					label={`More actions for ${day.name}`}
					items={dayMenu(day)}
				/>
			{/if}
		</div>

		<div bind:this={list}>
			{#each day.items as item, i (item.id)}
				{@const ex = exercise(item.exerciseId)}
				<div class="item" data-row animate:flip={{ duration: dragging === item.id ? 0 : 200 }}>
					{#if i > 0 && !readonly}
						<div class="gap">
							<button
								class="link"
								class:on={linkedToNext(day, i - 1)}
								aria-pressed={linkedToNext(day, i - 1)}
								aria-label={linkedToNext(day, i - 1)
									? `Split the Superset between ${exercise(day.items[i - 1].exerciseId).name} and ${ex.name}`
									: `Superset ${exercise(day.items[i - 1].exerciseId).name} with ${ex.name}`}
								onclick={() => toggleLink(day, i - 1)}
							>
								<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
									<path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1" />
									<path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1" />
								</svg>
							</button>
						</div>
					{:else if i > 0}
						<div class="gap"></div>
					{/if}
					{#snippet row()}
						<div class="line" class:ss={!!item.superset} class:lifted={dragging === item.id}>
							<button class="open" disabled={readonly} onclick={() => edit(i)}>
								<span class="letter">{letters[i]}</span>
								<span class="text">
									<span class="name" class:dim={readonly}>{ex.name}</span>
									<span class="support">
										{item.sets} × {range(item)}{#if item.note}&nbsp;· {item.note}{/if}
									</span>
								</span>
							</button>
							{#if !readonly}
								<span
									class="grip"
									role="button"
									tabindex="-1"
									aria-label="Drag to reorder"
									onpointerdown={(event) => grab(event, i)}
								>
									<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
										<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" />
									</svg>
								</span>
								<OverflowMenu
									name={`row-menu:${item.id}`}
									label={`More actions for ${ex.name}`}
									items={itemMenu(i)}
								/>
							{/if}
						</div>
					{/snippet}
					{#if readonly}
						{@render row()}
					{:else}
						<SwipeRow label="Delete" icon={ACTION_ICONS.delete} danger run={() => deleteItem(i)}>
							{@render row()}
						</SwipeRow>
					{/if}
				</div>
			{/each}
		</div>
		{#if !readonly}
			<button class="add" bind:this={addRow} onclick={openPicker}>
				<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
					<path d="M12 5v14M5 12h14" />
				</svg>
				Add Exercise
			</button>
		{/if}
	{/if}

	{#if !readonly}
		<button class="proto-toggle" onclick={() => (store.cycleProgramId = isLocked ? null : prog.id)}>
			PROTOTYPE: {isLocked ? 'end the Cycle' : 'start a Cycle on this Program'}
		</button>
	{/if}
</Scaffold>

{#snippet actions()}
	{#if !readonly}
		<IconButton
			label="Edit"
			icon={{ d: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4' }}
			onclick={editProgram}
		/>
	{/if}
	{#if action}
		<IconButton
			label={ACTION_LABEL[action]}
			icon={{ d: ACTION_ICONS[action] }}
			onclick={removeProgram}
		/>
	{/if}
{/snippet}

{#if isSheetOpen('proto-program')}
	<ProgramDialog
		title="Edit Program"
		start={programStart}
		bind:draft={programDraft}
		perWeekFixed={isLocked}
		onsave={saveProgram}
	/>
{/if}

{#if isSheetOpen('proto-name') && naming}
	<NameDialog
		headline={naming.headline}
		label="Workout Day name"
		value={naming.value}
		verb={naming.verb}
		onname={naming.done}
	/>
{/if}

{#if isSheetOpen('proto-pick') && day}
	<ExercisePicker {day} bind:picks onadd={addPicked} />
{/if}

{#if isSheetOpen('proto-presc') && editing}
	<PrescriptionDialog item={editing} bind:draft onsave={savePrescription} />
{/if}

<style>
	/* The Program's facts, in the words of its row on Programs. */
	.facts {
		margin: 0 0 12px;
		font-size: 14px;
		color: var(--muted);
	}
	.run {
		color: var(--accent);
	}
	/* M3 primary tabs that scroll, edge to edge under the app bar, with + at the end. */
	.tabs-row {
		display: flex;
		align-items: center;
		margin: 0 calc(-1 * var(--page-margin));
		padding-right: calc(var(--page-margin) - 12px);
		border-bottom: 1px solid var(--line);
	}
	.tabs {
		flex: 1;
		min-width: 0;
		display: flex;
		overflow-x: auto;
		padding: 0 calc(var(--page-margin) - 16px);
		scrollbar-width: none;
	}
	[role='tab'] {
		flex: none;
		position: relative;
		min-width: 48px;
		height: 48px;
		padding: 0 16px;
		font-size: 14px;
		font-weight: 500;
		color: var(--muted);
		white-space: nowrap;
	}
	[role='tab'].on {
		color: var(--accent);
	}
	/* The active indicator: 3px, as wide as the label, round on top. */
	[role='tab'].on::after {
		content: '';
		position: absolute;
		left: 16px;
		right: 16px;
		bottom: 0;
		height: 3px;
		border-radius: 3px 3px 0 0;
		background: var(--accent);
	}
	[role='tab']:focus-visible {
		outline-offset: -2px;
	}
	/* The ⋮'s 48px height, kept when it is hidden, so the header does not jump. */
	.dayhead {
		display: flex;
		align-items: center;
		justify-content: space-between;
		min-height: 48px;
		margin: 8px -12px 0 0;
	}
	.dayhead .label {
		margin: 0;
	}
	.item {
		position: relative;
	}
	.line {
		display: flex;
		align-items: center;
		border-left: 2px solid transparent;
		background: var(--bg);
	}
	.line.ss {
		border-left-color: var(--accent);
	}
	.line.lifted {
		background: var(--raised);
	}
	.open {
		flex: 1;
		min-width: 0;
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 72px;
		padding: 8px 0;
		text-align: left;
	}
	.open:disabled {
		cursor: default;
	}
	.letter {
		flex: none;
		width: 30px;
		padding-left: 6px;
		font: 13px var(--font-num);
		color: var(--muted);
	}
	.ss .letter {
		color: var(--accent);
	}
	.text {
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.name {
		font-size: 17px;
		font-weight: 500;
		overflow-wrap: anywhere;
	}
	.support {
		font-size: 14px;
		color: var(--muted);
	}
	.name.dim {
		color: var(--muted);
	}
	.grip {
		flex: none;
		display: grid;
		place-items: center;
		width: 48px;
		height: 48px;
		color: var(--muted);
		touch-action: none;
		cursor: grab;
	}
	.grip svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 3.5;
		stroke-linecap: round;
	}
	/* A line between two rows, with the Superset link on it in the letter column. */
	.gap {
		position: relative;
		height: 1px;
		background: var(--line);
		z-index: 1;
	}
	.link {
		position: absolute;
		left: 0;
		top: -14px;
		width: 28px;
		height: 28px;
		border-radius: 50%;
		background: var(--bg);
		border: 1px solid var(--line);
		color: var(--muted);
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
	.link svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 2.2;
		stroke-linecap: round;
	}
	/* The "+ Add …" row at the end of the list (fab-and-add.md rule 12). */
	.add {
		display: flex;
		align-items: center;
		gap: 12px;
		width: 100%;
		min-height: 56px;
		border-top: 1px solid var(--line);
		color: var(--accent);
		font-size: 17px;
		font-weight: 500;
		text-align: left;
	}
	.add svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
	}
	.proto-toggle {
		display: block;
		margin: 28px auto 0;
		min-height: 48px;
		padding: 0 12px;
		border: 1px dashed var(--dim);
		border-radius: var(--radius);
		font: 11px var(--font-num);
		color: var(--muted);
	}
</style>
