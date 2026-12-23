<script lang="ts">
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import IconButton from '#lib/components/IconButton.svelte';
	import OverflowMenu, { type MenuItem } from '#lib/components/OverflowMenu.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import Tabs from '#lib/components/Tabs.svelte';
	import { devicePrograms } from '#lib/device-store.js';
	import { ACTION_ICONS, EDIT_ICON, itemAction } from '#lib/exercises/item-action.js';
	import { back } from '#lib/navigation/browser-history.js';
	import { closeSheet, isSheetOpen, openSheet } from '#lib/navigation/navigation.js';
	import { showProblem } from '#lib/problem/problem.svelte.js';
	import ProgramDialog from '#lib/programs/ProgramDialog.svelte';
	import {
		daysLine,
		workoutDayMenu,
		type Program,
		type ProgramDraft,
		type ProgramLibrary,
		type WorkoutDay,
		type WorkoutDayAction
	} from '#lib/programs/programs.js';
	import WorkoutDayDialog from '#lib/programs/WorkoutDayDialog.svelte';
	import { showSnackbar } from '#lib/snackbar/snackbar.svelte.js';

	const DONE = { delete: 'deleted', archive: 'archived', restore: 'restored' };
	const LABELS: Record<WorkoutDayAction, string> = {
		rename: 'Rename',
		'move left': 'Move left',
		'move right': 'Move right',
		delete: 'Delete'
	};

	let library = $state<ProgramLibrary>();
	let all = $state<Readable<Program[] | undefined>>();

	onMount(async () => {
		library = await devicePrograms();
		all = library.live();
	});

	let leaving = $state<Program>();
	const live = $derived($all?.find((candidate) => candidate.id === page.params.program));
	const program = $derived(leaving ?? live);
	const action = $derived(program && library && itemAction(library, program, DONE));
	const days = $derived(program && library?.liveWorkoutDays(program.id));
	const tabs = $derived(($days ?? []).map((day) => ({ id: day.id, label: day.name })));
	const shapeFixed = $derived(!!program && (program.archived || program.cycleRunning));

	let selected = $state('');
	let coming = $state<string>();
	$effect(() => {
		const shown = (id?: string) => tabs.some((tab) => tab.id === id);
		if (shown(coming)) [selected, coming] = [coming ?? '', undefined];
		else if (tabs.length && !coming && !shown(selected)) selected = tabs[0].id;
	});
	const day = $derived($days?.find((shown) => shown.id === selected));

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

	function startAdding() {
		if (!program || !library) return;
		const programId = program.id;
		const programs = library;
		nameWith('New Workout Day', `Day ${tabs.length + 1}`, async (name) => {
			const added = await programs.addWorkoutDay(programId, name);
			if (!added.ok) return added.problem;
			coming = added.id;
			await closeSheet();
		});
	}

	function startRenaming(target: WorkoutDay) {
		const programs = library;
		if (!programs) return;
		nameWith('Rename Workout Day', target.name, async (name) => {
			const renamed = await programs.renameWorkoutDay(target.id, name);
			if (!renamed.ok) return renamed.problem;
			await closeSheet();
		});
	}

	async function command(headline: string, run: () => Promise<{ ok: boolean; problem?: string }>) {
		const result = await run();
		if (!result.ok) showProblem({ headline, text: result.problem ?? '' });
		return result.ok;
	}

	async function removeDay(target: WorkoutDay) {
		const programs = library;
		if (!programs) return;
		const at = tabs.findIndex((tab) => tab.id === target.id);
		const next = tabs[at + 1] ?? tabs[at - 1];
		if (!(await command("Couldn't delete", () => programs.removeWorkoutDay(target.id)))) return;
		if (selected === target.id && next) coming = next.id;
		showSnackbar({
			text: `${target.name} deleted`,
			subject: target.name,
			action: {
				label: 'Undo',
				async run() {
					if (await command("Couldn't undo", () => programs.undoRemoveWorkoutDay(target.id)))
						coming = target.id;
				}
			}
		});
	}

	function menuOf(target: WorkoutDay): MenuItem[] {
		if (!program || !$days || !library) return [];
		const programs = library;
		const run: Record<WorkoutDayAction, () => unknown> = {
			rename: () => startRenaming(target),
			'move left': () => command("Couldn't move", () => programs.moveWorkoutDay(target.id, 'left')),
			'move right': () =>
				command("Couldn't move", () => programs.moveWorkoutDay(target.id, 'right')),
			delete: () => removeDay(target)
		};
		return workoutDayMenu(program, $days, target.id).map((entry) => ({
			label: LABELS[entry.action],
			run: run[entry.action],
			disabled: entry.disabled,
			danger: entry.action === 'delete'
		}));
	}
</script>

<Scaffold
	title={program?.name ?? ($all ? 'Nothing here' : '')}
	subtitle={program && (program.archived ? 'Archived Program' : 'Program')}
	back
	actions={action ? actions : undefined}
>
	{#if program}
		<p class="facts">
			{#if program.cycleRunning}<span class="run">Cycle running ·</span>{/if}
			{daysLine(program)}
		</p>
		{#if tabs.length}
			<div class="days" class:dim={program.archived}>
				<Tabs label="Workout Days" {tabs} bind:selected end={shapeFixed ? undefined : add}>
					{#if day && !program.archived}
						<div class="dayhead">
							<OverflowMenu
								name={`row-menu:day-${day.id}`}
								label={`More actions for ${day.name}`}
								items={menuOf(day)}
							/>
						</div>
					{/if}
				</Tabs>
			</div>
		{/if}
	{:else if $all}
		<p class="lead">This Program is not on this Device.</p>
	{/if}
</Scaffold>

{#snippet add()}
	<IconButton label="Add Workout Day" icon={{ d: 'M12 5v14M5 12h14' }} onclick={startAdding} />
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

{#if naming && isSheetOpen('workout-day-name')}
	<WorkoutDayDialog headline={naming.headline} start={naming.start} onsave={naming.save} />
{/if}

<style>
	.facts {
		margin: 0 0 12px;
		font-size: 14px;
		color: var(--muted);
	}
	.run {
		color: var(--accent);
	}
	.days {
		margin: 0 calc(-1 * var(--page-margin));
	}
	.dim :global([role='tab']) {
		color: var(--muted);
	}
	.dayhead {
		display: flex;
		justify-content: flex-end;
		min-height: 48px;
		margin: 8px calc(var(--page-margin) - 12px) 0 0;
	}
</style>
