<!-- PROTOTYPE (issue #10), throwaway: one Exercise's page, for variants A and C. -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { closeSheet, openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import ExerciseDetail from '../prototype/ExerciseDetail.svelte';
	import ExerciseForm from '../prototype/ExerciseForm.svelte';
	import { find, type Exercise } from '../prototype/data.svelte.js';

	const exercise = $derived(find(page.params.id ?? ''));

	async function open(e: Exercise) {
		await closeSheet();
		await goto(resolve('/exercises/[id]', { id: e.id }), { replaceState: true });
	}
</script>

<main>
	{#if exercise}
		<ExerciseDetail
			{exercise}
			onedit={() => openSheet('proto-edit')}
			ondeleted={() => history.back()}
		/>
	{:else}
		<h1 class="title">Not found</h1>
		<p>Sample data resets on reload. Go back to the list.</p>
	{/if}
</main>

{#if openSheetName() === 'proto-edit' && exercise}
	<ExerciseForm {exercise} onsaved={() => closeSheet()} onopen={open} />
{/if}

<style>
	main {
		padding: 24px 20px 20px;
	}
</style>
