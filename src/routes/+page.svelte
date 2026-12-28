<script lang="ts">
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import EmptyCard from '#lib/components/EmptyCard.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import WideButton from '#lib/components/settings/WideButton.svelte';
	import { devicePrograms, deviceTraining } from '#lib/device-store.js';
	import NewProgram from '#lib/programs/NewProgram.svelte';
	import type { Program } from '#lib/programs/programs.js';
	import CycleWeeks from '#lib/training/CycleWeeks.svelte';
	import { takeKeptWeek, weekToChoose } from '#lib/training/kept-week.js';
	import StartCycle from '#lib/training/StartCycle.svelte';
	import type { Home } from '#lib/training/training.js';

	const left = takeKeptWeek();

	let home = $state<Readable<Home | undefined>>();
	let programs = $state<Readable<Program[] | undefined>>();

	onMount(async () => {
		home = (await deviceTraining()).home.live();
		programs = (await devicePrograms()).live();
	});

	let startCycle = $state<{ open: () => void }>();
	let newProgram = $state<{ open: () => void }>();
</script>

<Scaffold title="Home">
	{#if $home?.cycle}
		{#key $home.cycle.id}
			<CycleWeeks cycle={$home.cycle} opensOn={weekToChoose(left, $home.cycle)} />
		{/key}
	{:else if $home}
		<EmptyCard title="No Cycle running" />
		{#if $home.startable.length}
			<WideButton variant="primary" onclick={() => startCycle?.open()}>Start a Cycle</WideButton>
		{:else}
			<WideButton variant="primary" onclick={() => newProgram?.open()}>New Program</WideButton>
		{/if}
	{/if}
</Scaffold>

<StartCycle bind:this={startCycle} programs={$home?.startable ?? []} />
<NewProgram bind:this={newProgram} programs={$programs ?? []} />
