<script lang="ts">
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import Tabs from '#lib/components/Tabs.svelte';
	import { devicePrograms } from '#lib/device-store.js';
	import type { Program, ProgramLibrary } from '#lib/programs/programs.js';

	let library = $state<ProgramLibrary>();
	let all = $state<Readable<Program[] | undefined>>();

	onMount(async () => {
		library = await devicePrograms();
		all = library.live();
	});

	const program = $derived($all?.find((candidate) => candidate.id === page.params.program));
	const days = $derived(program && library?.liveWorkoutDays(program.id));
	const tabs = $derived(($days ?? []).map((day) => ({ id: day.id, label: day.name })));

	let selected = $state('');
	$effect(() => {
		if (tabs.length && !tabs.some((tab) => tab.id === selected)) selected = tabs[0].id;
	});
</script>

<Scaffold
	title={program?.name ?? ''}
	subtitle={program?.archived ? 'Archived Program' : 'Program'}
	back
>
	{#if tabs.length}
		<Tabs label="Workout Days" {tabs} bind:selected>
			<div></div>
		</Tabs>
	{/if}
</Scaffold>
