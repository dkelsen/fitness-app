<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import { motionMs } from '#lib/components/motion.js';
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
	import NoteLayers from './prototype/NoteLayers.svelte';
	import SetSheet from './prototype/SetSheet.svelte';
	import Cards from './prototype/Cards.svelte';
	import Radio from './prototype/Radio.svelte';
	import { addNote, layout, notesOf, openNotes } from './prototype/notes.svelte.js';
	import { screenMoved } from './prototype/tap.js';
	import {
		app,
		booted,
		exerciseOf,
		finish,
		leaveSession,
		missingCount,
		rangeFor,
		swap,
		type Slot
	} from './prototype/state.svelte.js';

	const session = $derived(app.session);

	let target = $state<Slot>();
	let chosen = $state('');
	let everywhere = $state(false);
	let picks = $state<{ query: string; ids: string[] }>({ query: '', ids: [] });
	let start = $state<PrescriptionDraft>({ sets: 0, from: 0, to: 0, note: '' });
	let draft = $state<PrescriptionDraft>({ sets: 0, from: 0, to: 0, note: '' });

	onMount(() => {
		void booted.then(() => {
			if (!app.session) void goto(resolve('/'), { replace: true });
		});
		document.getElementById('page-scroll')!.scrollTop = 0;
		return leaveSession;
	});

	function startSwap(slot: Slot) {
		target = slot;
		picks = { query: '', ids: [] };
		void openSheet('exercise-picker');
	}

	const focusGivenBack = () =>
		new Promise((done) => setTimeout(done, motionMs('--motion-exit-duration') + 50));

	async function picked(ids: string[]) {
		chosen = ids[0];
		everywhere = false;
		await closeSheetsFrom('exercise-picker');
		await focusGivenBack();
		await openSheet('lifting:swap');
		return true;
	}

	async function swapToday() {
		screenMoved();
		await closeSheet();
		swap(target!, chosen);
	}

	async function updateDay() {
		screenMoved();
		const { sets } = target!.rx;
		start = { sets, ...rangeFor(target!, exerciseOf(chosen).timed), note: '' };
		draft = { ...start };
		await closeSheet();
		await focusGivenBack();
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
		const swapItem = { label: 'Swap Exercise', run: () => startSwap(slot) };
		const notes = notesOf(slot, 'all');
		if (layout !== 'c') {
			const add = notes
				.filter((note) => !note.text)
				.map((note) => ({
					label: `Add note for ${note.name.toLowerCase()}`,
					run: () => addNote(slot, note.kind!)
				}));
			return [...add, swapItem];
		}
		if (notes.some((note) => note.text)) return [swapItem];
		return [{ label: 'Add note', run: () => openNotes(slot, 'all') }, swapItem];
	}

	async function done() {
		const name = session!.name;
		finish();
		await back();
		showSnackbar({ text: `${name} finished` });
	}

	function onfinish() {
		screenMoved();
		if (missingCount()) void openSheet('lifting:finish');
		else void done();
	}
</script>

<Scaffold
	title={session?.name ?? ''}
	subtitleLead={session && `Cycle Week ${session.week}`}
	subtitle={session && `Cycle Day ${session.day}`}
	back
>
	{#if session}
		<Cards {menu} {onfinish} />
	{/if}
</Scaffold>

{#if session}
	<SetSheet />
	<NoteLayers />
{/if}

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
				{#each [false, true] as update (update)}
					<label class="answer state-layer">
						{update ? 'Update the Workout Day' : 'This Lifting Session only'}
						<Radio
							name="swap"
							value={String(update)}
							checked={everywhere === update}
							onchange={() => (everywhere = update)}
						/>
					</label>
				{/each}
			</div>
		{/snippet}
		<button class="btn" onclick={() => void closeSheet()}>Cancel</button>
		<button class="btn" onclick={() => void (everywhere ? updateDay() : swapToday())}>Swap</button>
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

{#if openSheetName() === 'lifting:finish'}
	{@const missing = missingCount()}
	<BasicDialog headline="Finish with {missing} {missing === 1 ? 'Set' : 'Sets'} missing?">
		<button class="btn" onclick={() => void closeSheet()}>Keep logging</button>
		<button
			class="btn danger"
			onclick={async () => {
				screenMoved();
				await closeSheet();
				await done();
			}}
		>
			Finish
		</button>
	</BasicDialog>
{/if}

<style>
	.answer {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		min-height: 56px;
	}
	.answer + .answer {
		border-top: 1px solid var(--line);
	}
</style>
