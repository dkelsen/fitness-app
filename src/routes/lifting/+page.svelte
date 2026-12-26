<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import type { MenuItem } from '#lib/components/OverflowMenu.svelte';
	import { back } from '#lib/navigation/browser-history.js';
	import {
		closeSheet,
		closeSheetsFrom,
		isSheetOpen,
		openSheet,
		openSheetName
	} from '#lib/navigation/navigation.js';
	import ExercisePicker from '#lib/programs/ExercisePicker.svelte';
	import PrescriptionDialog from '#lib/programs/PrescriptionDialog.svelte';
	import type { PrescriptionDraft } from '#lib/programs/programs.js';
	import { showSnackbar } from '#lib/snackbar/snackbar.svelte.js';
	import VariantA from './prototype/VariantA.svelte';
	import VariantB from './prototype/VariantB.svelte';
	import VariantC from './prototype/VariantC.svelte';
	import {
		app,
		exerciseOf,
		finish,
		leaveSession,
		missingSets,
		swap,
		type Slot
	} from './prototype/state.svelte.js';

	const session = $derived(app.session);
	const Variant = $derived({ A: VariantA, B: VariantB, C: VariantC }[app.variant]);

	let target = $state<Slot>();
	let chosen = $state('');
	let picks = $state<{ query: string; ids: string[] }>({ query: '', ids: [] });
	let note = $state<{ kind: 'exercise' | 'session'; text: string }>({
		kind: 'exercise',
		text: ''
	});
	let start = $state<PrescriptionDraft>({ sets: 0, from: 0, to: 0, note: '' });
	let draft = $state<PrescriptionDraft>({ sets: 0, from: 0, to: 0, note: '' });

	onMount(() => {
		if (!app.session) void goto(resolve('/'), { replace: true });
		return leaveSession;
	});

	function editNote(slot: Slot, kind: 'exercise' | 'session') {
		target = slot;
		const text = kind === 'exercise' ? app.exerciseNotes[slot.rx.exerciseId] : slot.note;
		note = { kind, text: text ?? '' };
		void openSheet('lifting:note');
	}

	async function saveNote() {
		if (!target) return;
		if (note.kind === 'exercise') app.exerciseNotes[target.rx.exerciseId] = note.text.trim();
		else target.note = note.text.trim();
		await closeSheet();
	}

	function startSwap(slot: Slot) {
		target = slot;
		picks = { query: '', ids: [] };
		void openSheet('exercise-picker');
	}

	async function picked(ids: string[]) {
		if (!ids.length) return false;
		chosen = ids[0];
		await closeSheetsFrom('exercise-picker');
		await openSheet('lifting:swap');
		return true;
	}

	async function swapToday() {
		await closeSheet();
		swap(target!, chosen);
	}

	async function updateDay() {
		const { rx } = target!;
		const timed = exerciseOf(chosen).timed;
		const same = timed === exerciseOf(rx.exerciseId).timed;
		start = {
			sets: rx.sets,
			from: same ? rx.from : timed ? 30 : 8,
			to: same ? rx.to : timed ? 45 : 12,
			note: rx.note
		};
		draft = { ...start };
		await closeSheet();
		await openSheet('prescription-edit');
	}

	async function saveUpdate(saved: PrescriptionDraft) {
		swap(target!, chosen, {
			sets: saved.sets!,
			from: saved.from!,
			to: saved.to!,
			note: saved.note
		});
		await closeSheet();
		return true;
	}

	function menu(slot: Slot): MenuItem[] {
		return [
			{ label: 'Edit Exercise Note', run: () => editNote(slot, 'exercise') },
			{ label: 'Edit Lifting Session Note', run: () => editNote(slot, 'session') },
			{ label: 'Swap Exercise', run: () => startSwap(slot) }
		];
	}

	async function done() {
		const name = session!.name;
		finish();
		await back();
		showSnackbar({ text: `${name} finished` });
	}

	function onfinish() {
		if (!session!.started) void openSheet('lifting:nothing');
		else if (missingSets().length) void openSheet('lifting:finish');
		else void done();
	}
</script>

<Scaffold
	title={session?.name ?? ''}
	subtitle={session && `Week ${session.week} · Day ${session.day}`}
	back
>
	{#if session}
		<Variant {menu} {onfinish} />
	{/if}
</Scaffold>

{#if session && target && isSheetOpen('exercise-picker')}
	<ExercisePicker
		day={{ id: session.dayId, name: session.name, programId: app.cycle!.programId }}
		title="Swap {exerciseOf(target.rx.exerciseId).name}"
		save="Swap"
		single
		holds={new Set(session.slots.map((slot) => slot.rx.exerciseId))}
		exercises={app.exercises}
		bind:picks
		onsave={picked}
	/>
{/if}

{#if openSheetName() === 'lifting:swap' && target}
	<BasicDialog headline="Swap to {exerciseOf(chosen).name}?">
		{#snippet field()}
			<div class="answers">
				<button class="answer state-layer" onclick={() => void swapToday()}>
					This Lifting Session only
				</button>
				<button class="answer state-layer" onclick={() => void updateDay()}>
					Update the Workout Day
				</button>
			</div>
		{/snippet}
		<button class="btn" onclick={() => void closeSheet()}>Cancel</button>
	</BasicDialog>
{/if}

{#if isSheetOpen('prescription-edit') && target}
	<PrescriptionDialog
		title={exerciseOf(chosen).name}
		subtitle="Update {session?.name}"
		timed={exerciseOf(chosen).timed}
		{start}
		bind:draft
		onsave={saveUpdate}
	/>
{/if}

{#if openSheetName() === 'lifting:note' && target}
	{@const heading = note.kind === 'exercise' ? 'Exercise Note' : 'Lifting Session Note'}
	<BasicDialog headline={heading}>
		{#snippet field()}
			<div class="text-field">
				<textarea aria-label={heading} rows="3" bind:value={note.text}></textarea>
			</div>
		{/snippet}
		<button class="btn" onclick={() => void closeSheet()}>Cancel</button>
		<button class="btn" onclick={() => void saveNote()}>Save</button>
	</BasicDialog>
{/if}

{#if openSheetName() === 'lifting:finish'}
	{@const missing = missingSets()}
	<BasicDialog
		headline="Finish with Sets missing?"
		text={missing.map(({ name, sets }) => `${name}: Set ${sets.join(', ')}`).join('\n')}
	>
		<button class="btn" onclick={() => void closeSheet()}>Keep logging</button>
		<button
			class="btn"
			onclick={async () => {
				await closeSheet();
				await done();
			}}
		>
			Finish
		</button>
	</BasicDialog>
{/if}

{#if openSheetName() === 'lifting:nothing'}
	<BasicDialog
		headline="No Sets logged"
		text="A Lifting Session starts with its first Set. There is nothing to finish."
	>
		<button class="btn" onclick={() => void closeSheet()}>Keep logging</button>
	</BasicDialog>
{/if}

<style>
	.answers {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.answer {
		min-height: 56px;
		border: 1px solid var(--muted);
		border-radius: var(--radius);
		font-weight: 700;
	}
	:global(.dialog > p) {
		white-space: pre-line;
	}
</style>
