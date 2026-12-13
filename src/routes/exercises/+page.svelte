<!--
	PROTOTYPE (issue #10), throwaway: the Exercise library. Data is in-memory sample data
	(prototype/data.svelte.ts); a reload resets it.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { closeSheet, openSheetName } from '#lib/navigation/navigation.js';
	import Library from './prototype/Library.svelte';
	import ExerciseForm from './prototype/ExerciseForm.svelte';
	import { lib, type Exercise } from './prototype/data.svelte.js';

	async function open(e: Exercise) {
		await closeSheet();
		await goto(resolve('/exercises/[id]', { id: e.id }));
	}
	async function added(e: Exercise) {
		await closeSheet();
		// The new Exercise's page confirms it exists.
		await goto(resolve('/exercises/[id]', { id: e.id }));
	}
</script>

<Library />

{#if openSheetName() === 'proto-add'}
	<ExerciseForm draftName={lib.draftName} onsaved={added} onopen={open} />
{/if}
