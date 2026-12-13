<!-- PROTOTYPE (issue #10), throwaway: one Exercise's page, for variants A and C. -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { closeSheet, openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import ExerciseDetail from '../prototype/ExerciseDetail.svelte';
	import ExerciseForm from '../prototype/ExerciseForm.svelte';
	import PrototypeSwitcher from '#lib/components/PrototypeSwitcher.svelte';
	import { find, type Exercise } from '../prototype/data.svelte.js';

	const exercise = $derived(find(page.params.id ?? ''));
	// Round 9: looks for an archived Exercise, switched with ?variant=1..4.
	const looks = [
		{ key: '1', name: 'Status in eyebrow' },
		{ key: '2', name: 'Dimmed + tag' },
		{ key: '3', name: 'Strip on top' },
		{ key: '4', name: 'Restore at the thumb' }
	];
	const look = $derived(page.url.searchParams.get('variant') ?? '1');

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
			{look}
		/>
		{#if exercise.archived}<PrototypeSwitcher variants={looks} current={look} />{/if}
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
