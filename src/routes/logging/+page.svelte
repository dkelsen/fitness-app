<script lang="ts">
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { deviceTraining } from '#lib/device-store.js';
	import { isSheetOpen, openSheet } from '#lib/navigation/navigation.js';
	import { placeIn } from '#lib/training/cycle-day-address.js';
	import { keepWeek } from '#lib/training/kept-week.js';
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
		keepWeek(place);
		training = await deviceTraining();
		live = training.logging(place).live();
	});

	const shown = $derived($live);

	let opened = $state<{ exercise: LoggingExercise; box: SetBox }>();

	function open(exercise: LoggingExercise, box: SetBox) {
		opened = { exercise, box };
		void openSheet('log-set');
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
	{:else if shown === null}
		<p class="lead">This Cycle Day can't be logged.</p>
	{/if}
</Scaffold>

{#if training && opened && isSheetOpen('log-set')}
	{@const log = training}
	<LogSet {...opened} onlog={(set: SetDraft) => log.log(place, set)} />
{/if}
