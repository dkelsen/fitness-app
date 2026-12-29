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
	import StartCycle from '#lib/training/StartCycle.svelte';
	import type { Home } from '#lib/training/training.js';

	let home = $state<Readable<Home | undefined>>();
	let programs = $state<Readable<Program[] | undefined>>();

	onMount(async () => {
		home = (await deviceTraining()).home.live();
		programs = (await devicePrograms()).live();
	});

	let startCycle = $state<{ open: (programId?: string) => void }>();
	let newProgram = $state<{ open: () => void }>();

	function openStartCycle() {
		const last = $home?.finished?.programId;
		startCycle?.open($home?.startable.find(({ id }) => id === last)?.id);
	}
</script>

<Scaffold title="Home">
	{#if $home?.cycle}
		{#key $home.cycle.id}
			<CycleWeeks cycle={$home.cycle} />
		{/key}
	{:else if $home}
		{@const { finished } = $home}
		<EmptyCard title={finished ? 'Cycle finished' : 'No Cycle running'} text={finished?.program} />
		{#if $home.startable.length}
			<WideButton variant="primary" onclick={openStartCycle}>Start a Cycle</WideButton>
		{:else}
			<WideButton variant="primary" onclick={() => newProgram?.open()}>New Program</WideButton>
		{/if}
	{/if}
</Scaffold>

<StartCycle bind:this={startCycle} programs={$home?.startable ?? []} />
<NewProgram bind:this={newProgram} programs={$programs ?? []} />
