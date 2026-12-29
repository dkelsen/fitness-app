<script lang="ts">
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import WideButton from '#lib/components/settings/WideButton.svelte';
	import { deviceTraining } from '#lib/device-store.js';
	import { back } from '#lib/navigation/browser-history.js';
	import {
		closeSheet,
		closeSheetIfOnTop,
		isSheetOpen,
		openSheet
	} from '#lib/navigation/navigation.js';
	import { showProblem } from '#lib/problem/problem.svelte.js';
	import { placeIn } from '#lib/training/cycle-day-address.js';
	import LoggingCards from '#lib/training/LoggingCards.svelte';
	import LogSet from '#lib/training/LogSet.svelte';
	import type {
		LoggingExercise,
		LoggingPage,
		SetBox,
		SetDraft,
		TrainingLog
	} from '#lib/training/training.js';

	const place = placeIn(page.url.searchParams);

	let training = $state<TrainingLog>();
	let live = $state<Readable<LoggingPage | null | undefined>>();

	onMount(async () => {
		training = await deviceTraining();
		live = training.logging(place).live();
	});

	let leaving = $state<LoggingPage>();
	const shown = $derived(leaving ?? $live);

	let opened = $state<{ exercise: LoggingExercise; box: SetBox }>();

	function open(exercise: LoggingExercise, box: SetBox) {
		opened = { exercise, box };
		void openSheet('log-set');
	}

	let askedAbout = $state(0);

	function askToFinish() {
		if (!shown) return;
		if (!shown.missing) return void finish();
		askedAbout = shown.missing;
		void openSheet('finish');
	}

	async function finish() {
		if (!training || !shown || leaving) return;
		leaving = shown;
		const finished = await training.finish(place);
		if (!finished.ok) {
			leaving = undefined;
			showProblem({ headline: "Couldn't finish", text: finished.problem });
			return;
		}
		await closeSheetIfOnTop('finish');
		await back();
	}
</script>

<Scaffold
	title={shown?.name ?? (shown === null ? 'Nothing here' : '')}
	subtitleLead={shown ? `Cycle Week ${shown.week}` : undefined}
	subtitle={shown ? `Cycle Day ${shown.day}` : undefined}
	back
>
	{#if shown}
		<LoggingCards exercises={shown.exercises} onopen={open} />
		{#if shown.inProgress}
			<WideButton variant="surface" onclick={askToFinish}>Finish</WideButton>
		{/if}
	{:else if shown === null}
		<p class="lead">This Cycle Day can't be logged.</p>
	{/if}
</Scaffold>

{#if training && opened && isSheetOpen('log-set')}
	{@const log = training}
	<LogSet {...opened} onlog={(set: SetDraft) => log.log(place, set)} />
{/if}

{#if isSheetOpen('finish')}
	<BasicDialog headline={`Finish with ${askedAbout} ${askedAbout === 1 ? 'Set' : 'Sets'} missing?`}>
		<button class="btn" onclick={() => void closeSheet()}>Keep logging</button>
		<button class="btn danger" onclick={() => void finish()}>Finish</button>
	</BasicDialog>
{/if}
