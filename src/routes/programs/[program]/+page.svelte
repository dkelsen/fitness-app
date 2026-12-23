<script lang="ts">
	import { page } from '$app/state';
	import { onMount, tick } from 'svelte';
	import { flip } from 'svelte/animate';
	import type { Readable } from 'svelte/store';
	import { giveFocus, refocusWhenLost } from '#lib/components/focus.js';
	import EmptyCard from '#lib/components/EmptyCard.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { ADD_ICON, LINK_ICON } from '#lib/components/icons.js';
	import IconButton from '#lib/components/IconButton.svelte';
	import TextButton from '#lib/components/TextButton.svelte';
	import OverflowMenu, { type MenuItem } from '#lib/components/OverflowMenu.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import Tabs from '#lib/components/Tabs.svelte';
	import { deviceExercises, devicePrograms } from '#lib/device-store.js';
	import { loggedAs, type Exercise } from '#lib/exercises/exercises.js';
	import { muscleGroupOf } from '#lib/exercises/muscles.js';
	import { curveOf, motionMs } from '#lib/components/motion.js';
	import { ACTION_ICONS, EDIT_ICON, itemAction } from '#lib/exercises/item-action.js';
	import { back } from '#lib/navigation/browser-history.js';
	import {
		closeSheet,
		closeSheetsFrom,
		isSheetOpen,
		openSheet
	} from '#lib/navigation/navigation.js';
	import { showProblem } from '#lib/problem/problem.svelte.js';
	import { dragRow } from '#lib/programs/drag.js';
	import { holdWhile } from '#lib/programs/hold.js';
	import ExercisePicker from '#lib/programs/ExercisePicker.svelte';
	import PrescriptionDialog from '#lib/programs/PrescriptionDialog.svelte';
	import PrescriptionRow from '#lib/programs/PrescriptionRow.svelte';
	import ProgramDialog from '#lib/programs/ProgramDialog.svelte';
	import {
		canAddWorkoutDay,
		daysLine,
		linkedToNext,
		nextWorkoutDayName,
		prescriptionMenu,
		SAVE_FAILED,
		workoutDayMenu,
		type Prescription,
		type PrescriptionAction,
		type PrescriptionDraft,
		type Program,
		type ProgramDraft,
		type ProgramLibrary,
		type WorkoutDay,
		type WorkoutDayAction
	} from '#lib/programs/programs.js';
	import WorkoutDayDialog from '#lib/programs/WorkoutDayDialog.svelte';
	import { showSnackbar } from '#lib/snackbar/snackbar.svelte.js';

	const LABELS: Record<WorkoutDayAction, string> = {
		rename: 'Rename',
		'move left': 'Move left',
		'move right': 'Move right',
		delete: 'Delete'
	};
	const ROW_LABELS: Record<PrescriptionAction, string> = {
		'move up': 'Move up',
		'move down': 'Move down',
		delete: 'Delete'
	};

	let library = $state<ProgramLibrary>();
	let all = $state<Readable<Program[] | undefined>>();
	let exercises = $state<Readable<Exercise[] | undefined>>();

	onMount(async () => {
		library = await devicePrograms();
		all = library.live();
		exercises = (await deviceExercises()).live();
	});

	let leaving = $state<Program>();
	const live = $derived($all?.find((candidate) => candidate.id === page.params.program));
	const program = $derived(leaving ?? live);
	const action = $derived(program && library && itemAction(library, program));
	const programId = $derived(program?.id);
	const days = $derived(
		programId && library
			? holdWhile(library.liveWorkoutDays(programId), () => !!leaving)
			: undefined
	);
	const tabs = $derived(($days ?? []).map((day) => ({ id: day.id, label: day.name })));
	const shapeFixed = $derived(!program || !canAddWorkoutDay(program));

	let selected = $state('');
	let coming = $state<string>();
	$effect(() => {
		const shown = (id?: string) => tabs.some((tab) => tab.id === id);
		if (shown(coming)) [selected, coming] = [coming ?? '', undefined];
		else if (tabs.length && !coming && !shown(selected)) selected = tabs[0].id;
	});
	const day = $derived($days?.find((shown) => shown.id === selected));
	const dayId = $derived(day?.id);
	const held = $derived(
		dayId && library ? holdWhile(library.livePrescriptions(dayId), () => !!leaving) : undefined
	);

	let order = $state<string[]>();
	let dragging = $state<string>();
	let list = $state<HTMLElement>();
	const rows = $derived.by(() => {
		const shown = $held ?? [];
		if (!order) return shown;
		const byId = new Map(shown.map((prescription) => [prescription.id, prescription]));
		return order.flatMap((id) => byId.get(id) ?? []);
	});

	function grab(event: PointerEvent, prescription: Prescription) {
		if (!list || !library || event.button !== 0) return;
		const drag = library.dragPrescription(rows, prescription.id);
		order = drag.order;
		dragging = prescription.id;
		dragRow(
			event,
			list,
			(to) => {
				drag.moveTo(to);
				order = drag.order;
			},
			async (cancelled) => {
				dragging = undefined;
				await command("Couldn't move", () => (cancelled ? drag.cancel() : drag.drop()));
				order = undefined;
			}
		);
	}

	async function toggleSuperset(above: Prescription, below: Prescription, linked: boolean) {
		if (linked)
			await command("Couldn't split", (programs) => programs.splitSuperset(above.id, below.id));
		else await command("Couldn't join", (programs) => programs.joinSuperset(above.id, below.id));
	}

	async function removeWithUndo(
		name: string,
		remove: Run,
		undo: Run,
		undone?: () => void
	): Promise<boolean> {
		if (!(await command("Couldn't delete", remove))) return false;
		showSnackbar({
			text: `${name} deleted`,
			subject: name,
			action: {
				label: 'Undo',
				async run() {
					if (await command("Couldn't undo", undo)) undone?.();
				}
			}
		});
		return true;
	}

	function removePrescription(target: Prescription): Promise<boolean> {
		return removeWithUndo(
			target.exercise,
			(programs) => programs.removePrescription(target.id),
			(programs) => programs.undoRemovePrescription(target)
		);
	}

	function menuItems<Action extends string>(
		entries: readonly { action: Action; disabled?: boolean }[],
		labels: Record<Action, string>,
		run: Record<Action, () => unknown>
	): MenuItem[] {
		return entries.map(({ action, disabled }) => ({
			label: labels[action],
			run: run[action],
			disabled,
			danger: action === 'delete'
		}));
	}

	const rowMoveMs = () =>
		matchMedia('(prefers-reduced-motion: reduce)').matches
			? 0
			: motionMs('--motion-spatial-default');

	function keepFocusOnRows(find: () => HTMLElement | null | undefined) {
		if (list) refocusWhenLost(list, find);
	}

	function rowMenuButton(target: Prescription) {
		return list?.querySelector<HTMLElement>(
			`[aria-label="${CSS.escape(`More actions for ${target.exercise}`)}"]`
		);
	}

	function openerOf(target: Prescription) {
		return rowMenuButton(target)
			?.closest('[data-rx-row]')
			?.querySelector<HTMLElement>('[data-list-stop]');
	}

	async function movePrescription(
		target: Prescription,
		way: 'up' | 'down',
		refocus: () => HTMLElement | null | undefined
	) {
		const moved = await command("Couldn't move", (programs) =>
			programs.movePrescription(target.id, way)
		);
		keepFocusOnRows(refocus);
		return moved;
	}

	function gripOf(target: Prescription) {
		return list?.querySelector<HTMLElement>(
			`[aria-label="${CSS.escape(`Reorder ${target.exercise}`)}"]`
		);
	}

	function moveByKey(target: Prescription, way: 'up' | 'down') {
		const at = rows.findIndex((row) => row.id === target.id);
		if (way === 'up' ? at <= 0 : at < 0 || at >= rows.length - 1) return;
		void movePrescription(target, way, () => gripOf(target));
	}

	function rowMenu(target: Prescription): MenuItem[] {
		const move = (way: 'up' | 'down') => movePrescription(target, way, () => rowMenuButton(target));
		const remove = async () => {
			const at = rows.findIndex((row) => row.id === target.id);
			const next = rows[at + 1] ?? rows[at - 1];
			const removed = await removePrescription(target);
			if (removed) keepFocusOnRows(() => (next ? openerOf(next) : addButton));
			return removed;
		};
		return menuItems(
			prescriptionMenu(rows, target.id).map((action) => ({ action })),
			ROW_LABELS,
			{
				'move up': () => move('up'),
				'move down': () => move('down'),
				delete: remove
			}
		);
	}

	let editing = $state<Prescription>();
	let prescriptionStart = $state<PrescriptionDraft>({ sets: 0, from: 0, to: 0, note: '' });
	let prescriptionDraft = $state<PrescriptionDraft>({ sets: 0, from: 0, to: 0, note: '' });
	const editedExercise = $derived(
		editing && ($exercises ?? []).find((exercise) => exercise.id === editing?.exerciseId)
	);
	const editedSubtitle = $derived.by(() => {
		const muscle = editedExercise?.primaryMuscle;
		const group = muscle ? muscleGroupOf(muscle) : '';
		return editing?.timed ? [group, loggedAs(true)].filter(Boolean).join(' · ') : group;
	});

	let editFrom = $state<DOMRect>();

	function startEditingPrescription(target: Prescription, from?: DOMRect) {
		editing = target;
		editFrom = from;
		prescriptionStart = { sets: target.sets, from: target.from, to: target.to, note: target.note };
		prescriptionDraft = { ...prescriptionStart };
		void openSheet('prescription-edit');
	}

	async function savePrescription(saved: PrescriptionDraft): Promise<boolean> {
		if (!editing) return false;
		const target = editing;
		if (
			!(await command("Couldn't save", (programs) => programs.editPrescription(target.id, saved)))
		)
			return false;
		await closeSheet();
		return true;
	}

	let addButton = $state<HTMLButtonElement>();
	let picking = $state<WorkoutDay>();
	let picks = $state<{ query: string; ids: string[] }>({ query: '', ids: [] });
	const holds = $derived(new Set(($held ?? []).map((prescription) => prescription.exerciseId)));

	function startPicking() {
		if (!day) return;
		picking = day;
		picks = { query: '', ids: [] };
		void openSheet('exercise-picker');
	}

	async function savePicks(ids: string[]): Promise<boolean> {
		if (!library || !picking) return false;
		const target = picking;
		const result = await library.addPrescriptions(target, ids);
		const gone = !result.ok && result.deletedElsewhere === true;
		if (result.ok || gone) {
			picks = { query: '', ids: [] };
			await closeSheetsFrom('exercise-picker');
		}
		if (!result.ok) showProblem({ headline: "Couldn't add", text: result.problem });
		return result.ok || gone;
	}

	let draft = $state<ProgramDraft>({ name: '', perWeek: 1 });
	let start = $state<ProgramDraft>({ name: '', perWeek: 1 });
	let naming = $state<{
		headline: string;
		start: string;
		save: (name: string) => Promise<string | undefined>;
	}>();

	async function act() {
		if (!action || leaving) return;
		const deleting = action.kind === 'delete';
		if (deleting) leaving = live;
		const done = await action.run();
		if (done && deleting) await back();
		else leaving = undefined;
	}

	function startEditing() {
		if (!program) return;
		start = { name: program.name, perWeek: program.perWeek };
		draft = { ...start };
		void openSheet('program-edit');
	}

	async function saveProgram(saved: ProgramDraft): Promise<string | undefined> {
		if (!program || !library) return undefined;
		const result = await library.edit(program.id, saved);
		if (!result.ok) return result.problem;
		await closeSheet();
	}

	function nameWith(
		headline: string,
		name: string,
		run: (name: string) => Promise<string | undefined>
	) {
		naming = { headline, start: name, save: run };
		void openSheet('workout-day-name');
	}

	function failedOrRefused(headline: string, problem: string): string | undefined {
		if (problem !== SAVE_FAILED) return problem;
		showProblem({ headline, text: problem });
		return undefined;
	}

	function startAdding() {
		if (!program || !library) return;
		const programId = program.id;
		const programs = library;
		nameWith('Add Workout Day', nextWorkoutDayName($days ?? []), async (name) => {
			const added = await programs.addWorkoutDay(programId, name);
			if (!added.ok) return failedOrRefused("Couldn't save", added.problem);
			coming = added.id;
			await closeSheet();
		});
	}

	function startRenaming(target: WorkoutDay) {
		if (!library) return;
		const programs = library;
		nameWith('Rename Workout Day', target.name, async (name) => {
			const renamed = await programs.renameWorkoutDay(target.id, name);
			if (!renamed.ok) return failedOrRefused("Couldn't save", renamed.problem);
			await closeSheet();
		});
	}

	type Run = (programs: ProgramLibrary) => Promise<{ ok: boolean; problem?: string }>;

	async function command(headline: string, run: Run) {
		if (!library) return false;
		const result = await run(library);
		if (!result.ok) showProblem({ headline, text: result.problem ?? '' });
		return result.ok;
	}

	async function removeDay(target: WorkoutDay) {
		const at = tabs.findIndex((tab) => tab.id === target.id);
		const next = tabs[at + 1] ?? tabs[at - 1];
		const removed = await removeWithUndo(
			target.name,
			(programs) => programs.removeWorkoutDay(target.id),
			(programs) => programs.undoRemoveWorkoutDay(target),
			() => (coming = target.id)
		);
		if (removed && selected === target.id && next) coming = next.id;
		if (removed) gone = target.id;
	}

	let gone = $state<string>();
	$effect(() => {
		if (!gone || tabs.some((tab) => tab.id === gone)) return;
		gone = undefined;
		void tick().then(() => {
			const shown = document.querySelector<HTMLElement>('main [role="tab"][aria-selected="true"]');
			if (shown) giveFocus(shown);
		});
	});

	function menuOf(target: WorkoutDay): MenuItem[] {
		if (!program || !$days) return [];
		const move = (way: 'left' | 'right') =>
			command("Couldn't move", (programs) => programs.moveWorkoutDay(target.id, way));
		return menuItems(workoutDayMenu(program, $days, target.id), LABELS, {
			rename: () => startRenaming(target),
			'move left': () => move('left'),
			'move right': () => move('right'),
			delete: () => removeDay(target)
		});
	}
</script>

<Scaffold
	title={program?.name ?? ($all ? 'Nothing here' : '')}
	subtitle={program && (program.archived ? 'Archived Program' : 'Program')}
	back
	actions={action ? actions : undefined}
>
	{#if program}
		<p class="lead">
			{#if program.cycleRunning}<span class="run">Cycle running ·</span>{/if}
			{daysLine(program)}
		</p>
		{#if tabs.length}
			<div class="days" class:dim={program.archived}>
				<Tabs
					label="Workout Days"
					{tabs}
					sticky
					bind:selected
					end={shapeFixed && (!day || program.archived) ? undefined : tabEnd}
				>
					{#if day}
						<ul class="prescriptions" aria-label="Exercises in {day.name}" bind:this={list}>
							{#each rows as prescription, at (prescription.id)}
								<li
									data-row
									animate:flip={{
										duration: dragging === prescription.id ? 0 : rowMoveMs(),
										easing: curveOf('--motion-spatial')
									}}
								>
									<PrescriptionRow
										{prescription}
										readonly={program.archived}
										lifted={dragging === prescription.id}
										grouped={linkedToNext(rows, at - 1) || linkedToNext(rows, at)}
										menu={rowMenu(prescription)}
										onopen={(from?: DOMRect) => startEditingPrescription(prescription, from)}
										ongrab={(event: PointerEvent) => grab(event, prescription)}
										onmove={(way: 'up' | 'down') => moveByKey(prescription, way)}
										onremove={() => removePrescription(prescription)}
									/>
									{#if !program.archived}
										{@const below = rows[at + 1]}
										{@const linked = linkedToNext(rows, at)}
										<div class="joint" class:on={linked}>
											{#if below && !dragging}
												<button
													class="link state-layer"
													class:on={linked}
													aria-pressed={linked}
													aria-label={linked
														? `Split the Superset between ${prescription.exercise} and ${below.exercise}`
														: `Superset ${prescription.exercise} with ${below.exercise}`}
													onclick={() => toggleSuperset(prescription, below, linked)}
												>
													<Icon icon={LINK_ICON} size={16} />
												</button>
											{/if}
										</div>
									{/if}
								</li>
							{/each}
						</ul>
						{#if $held && !rows.length}
							<div class="empty"><EmptyCard title="No Exercises yet" /></div>
						{/if}
						{#if !program.archived}
							<div class="add">
								<TextButton icon={ADD_ICON} bind:element={addButton} onclick={startPicking}>
									Add Exercise
								</TextButton>
							</div>
						{/if}
					{/if}
				</Tabs>
			</div>
		{/if}
	{:else if $all}
		<p class="lead">This Program is not on this Device.</p>
	{/if}
</Scaffold>

{#snippet tabEnd()}
	{#if !shapeFixed}
		<IconButton label="Add Workout Day" icon={ADD_ICON} onclick={startAdding} />
	{/if}
	{#if day && program && !program.archived}
		<OverflowMenu
			name={`row-menu:day-${day.id}`}
			label={`More actions for ${day.name}`}
			items={menuOf(day)}
		/>
	{/if}
{/snippet}

{#snippet actions()}
	{#if action}
		{#if action.kind !== 'restore'}
			<IconButton label="Edit" icon={EDIT_ICON} onclick={startEditing} />
		{/if}
		<IconButton
			label={action.label}
			icon={ACTION_ICONS[action.kind]}
			danger={action.danger}
			onclick={act}
		/>
	{/if}
{/snippet}

{#if program && isSheetOpen('program-edit')}
	<ProgramDialog
		title="Edit Program"
		{start}
		bind:draft
		programs={$all ?? []}
		editing={program}
		perWeekFixed={program.cycleRunning}
		onsave={saveProgram}
	/>
{/if}

{#if picking && isSheetOpen('exercise-picker')}
	<ExercisePicker
		day={picking}
		{holds}
		exercises={$exercises ?? []}
		bind:picks
		onsave={savePicks}
	/>
{/if}

{#if editing && isSheetOpen('prescription-edit')}
	<PrescriptionDialog
		title={editing.exercise}
		subtitle={editedSubtitle}
		timed={editing.timed}
		start={prescriptionStart}
		from={editFrom}
		bind:draft={prescriptionDraft}
		onsave={savePrescription}
	/>
{/if}

{#if naming && isSheetOpen('workout-day-name')}
	<WorkoutDayDialog headline={naming.headline} start={naming.start} onsave={naming.save} />
{/if}

<style>
	.run {
		color: var(--accent);
	}
	.days {
		margin: 0 calc(-1 * var(--page-margin));
	}
	.dim :global([role='tab']) {
		color: var(--muted);
	}
	.empty {
		margin: 0 var(--page-margin);
	}
	.prescriptions {
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.prescriptions li {
		position: relative;
	}
	.prescriptions li + li {
		border-top: 1px solid var(--line);
	}
	.prescriptions:has(.joint) li + li {
		border-top: 0;
	}
	.joint {
		position: relative;
		height: 48px;
	}
	.joint::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		top: 50%;
		border-top: 1px solid var(--line);
	}
	.joint.on {
		box-shadow: inset 2px 0 var(--accent);
	}
	.joint.on::after,
	li:last-child .joint::after {
		content: none;
	}
	.link {
		position: absolute;
		z-index: 1;
		top: 0;
		left: calc(var(--page-margin) - 12px);
		display: grid;
		place-items: center;
		width: 48px;
		height: 48px;
		border-radius: 50%;
		color: var(--muted);
	}
	.link::before {
		content: '';
		position: absolute;
		inset: 10px;
		border: 1px solid var(--line);
		border-radius: 50%;
		background: var(--bg);
	}
	.link.on {
		color: var(--accent);
	}
	.link.on::before {
		border-color: var(--accent);
	}
	.link :global(svg) {
		position: relative;
	}
	.prescriptions:has(.joint) ~ .add {
		margin-top: 0;
	}
	.add {
		margin: 8px var(--page-margin) 0;
	}
</style>
