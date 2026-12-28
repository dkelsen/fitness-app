<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import EmptyCard from '#lib/components/EmptyCard.svelte';
	import Fab from '#lib/components/Fab.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { devicePrograms } from '#lib/device-store.js';
	import {
		closeSheet,
		goToPage,
		isSheetOpen,
		openSheet,
		openSheetName
	} from '#lib/navigation/navigation.js';
	import ProgramDialog from '#lib/programs/ProgramDialog.svelte';
	import ProgramRow from '#lib/programs/ProgramRow.svelte';
	import { programCount, type Program, type ProgramDraft } from '#lib/programs/programs.js';
	import BusyDialog from '../lifting/prototype/BusyDialog.svelte';
	import StartCycleDialog from '../lifting/prototype/StartCycleDialog.svelte';
	import {
		app,
		booted,
		cycleProgram,
		inProgress,
		startablePrograms
	} from '../lifting/prototype/state.svelte.js';

	let all = $state<Readable<Program[] | undefined>>();

	onMount(async () => {
		await booted;
		all = (await devicePrograms()).live();
	});

	const programs = $derived($all ?? []);
	const active = $derived(programs.filter((program) => !program.archived));
	const archived = $derived(programs.filter((program) => program.archived));

	const START: ProgramDraft = { name: '', perWeek: 3 };
	let draft = $state<ProgramDraft>({ ...START });
	let fabBox = $state<DOMRect>();

	$effect(() => {
		if (!isSheetOpen('program-add')) fabBox = undefined;
	});

	function startAdding(fab: HTMLElement) {
		draft = { ...START };
		fabBox = fab.getBoundingClientRect();
		void openSheet('program-add');
	}

	async function create(saved: ProgramDraft): Promise<string | undefined> {
		const result = await (await devicePrograms()).create(saved);
		if (!result.ok) return result.problem;
		await closeSheet();
		await goto(resolve('/programs/[program]', { program: result.id }));
	}

	const startable = $derived(new Set(startablePrograms().map((program) => program.id)));
	const running = $derived(inProgress());
	let picked = $state<string>();
	let starting = $state(false);
	let before: typeof app.cycle;

	function startCycleOf(id: string) {
		picked = id;
		if (running) void openSheet('lifting:busy');
		else if (cycleProgram()) void openSheet('lifting:end-cycle');
		else void open();
	}

	async function open() {
		before = app.cycle;
		starting = true;
		await openSheet('lifting:start-cycle');
	}

	async function end() {
		await closeSheet();
		await open();
	}

	async function resume() {
		await goToPage('home');
		await goto(resolve('/lifting'));
	}

	$effect(() => {
		if (!starting || openSheetName() || app.cycle === before) return;
		starting = false;
		void goToPage('home');
	});
</script>

<Scaffold title="Programs" variant="bare" {fab}>
	{#if active.length}
		<p class="lead">{programCount(active.length)}</p>
		{#each active as program (program.id)}
			<ProgramRow
				{program}
				start={startable.has(program.id) ? () => startCycleOf(program.id) : undefined}
			/>
		{/each}
	{:else if $all}
		<EmptyCard title="No Programs yet" />
	{/if}
	{#if archived.length}
		<div class="small">
			<a class="state-layer" href={resolve('/programs/archived')}>
				Archived<span class="n">{archived.length}</span>
			</a>
		</div>
	{/if}
</Scaffold>

{#snippet fab()}
	<Fab label="New Program" onclick={startAdding} />
{/snippet}

{#if isSheetOpen('program-add')}
	<ProgramDialog
		title="New Program"
		start={START}
		bind:draft
		{programs}
		from={fabBox}
		onsave={create}
	/>
{/if}

{#if openSheetName() === 'lifting:start-cycle' || (openSheetName() === 'discard' && starting)}
	<StartCycleDialog {picked} />
{/if}

{#if openSheetName() === 'lifting:busy' && running}
	<BusyDialog name={running.name} {resume} />
{/if}

{#if openSheetName() === 'lifting:end-cycle'}
	<BasicDialog
		headline="End your current Cycle?"
		text="{cycleProgram()
			?.name} ends when you start the new Cycle. Your logged Sets stay in History."
	>
		<button class="btn" onclick={() => void closeSheet()}>Cancel</button>
		<button class="btn danger" onclick={() => void end()}>Continue</button>
	</BasicDialog>
{/if}

<style>
	.small {
		margin-top: 16px;
		padding-top: 12px;
		border-top: 1px solid var(--line);
	}
	.small a {
		display: flex;
		justify-content: space-between;
		align-items: center;
		min-height: 48px;
		margin-inline: calc(-1 * var(--page-margin));
		padding: 6px var(--page-margin);
		font-size: 20px;
		font-weight: 500;
		color: var(--ink);
		text-decoration: none;
	}
	.n {
		font: 400 14px var(--font-num);
		color: var(--muted);
	}
</style>
