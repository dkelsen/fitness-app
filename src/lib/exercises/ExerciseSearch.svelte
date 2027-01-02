<script lang="ts">
	import { goto, replaceState } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Snippet } from 'svelte';
	import Fab from '#lib/components/Fab.svelte';
	import TextButton from '#lib/components/TextButton.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import SearchBar from '#lib/components/SearchBar.svelte';
	import SearchView from '#lib/components/SearchView.svelte';
	import { comeBackOnScrollUp } from '#lib/components/scroll-back.js';
	import { deviceExercises } from '#lib/device-store.js';
	import {
		cameByMenuTo,
		closeSheet,
		closeSheetsFrom,
		isSheetOpen,
		openSheet
	} from '#lib/navigation/navigation.js';
	import ExerciseDialog from './ExerciseDialog.svelte';
	import ExerciseRow from './ExerciseRow.svelte';
	import SearchCount from './SearchCount.svelte';
	import { SearchViewState } from './search-view-state.svelte.js';
	import { normalizeName, sameName, type Exercise, type ExerciseDraft } from './exercises.js';
	import { searchInList } from './search.js';

	let {
		exercises: loaded,
		onPage,
		canAdd = true,
		title,
		subtitle,
		back = false,
		searchAppBar = false,
		children
	}: {
		exercises: readonly Exercise[] | undefined;
		onPage: (exercise: Exercise) => boolean;
		canAdd?: boolean;
		title: string;
		subtitle?: string;
		back?: boolean;
		searchAppBar?: boolean;
		children: Snippet;
	} = $props();

	const exercises = $derived(loaded ?? []);
	const searchable = $derived(!loaded || loaded.some(onPage));

	const search = new SearchViewState();
	let focusField = $state(true);
	let resultLeft = $state<string>();
	let draftName = $state('');
	let fabBox = $state<DOMRect>();
	let leaving = false;

	const q = $derived(normalizeName(search.query));
	const results = $derived(searchInList(exercises, q, onPage));
	const total = $derived(results.here.length + results.elsewhere.length + results.archived.length);
	const exists = $derived(!!q && !!sameName(q, exercises));

	$effect(() => {
		const text = page.state.search;
		const byMenu = cameByMenuTo(page.url.pathname);
		if (text === undefined || leaving || isSheetOpen('search')) return;
		if (byMenu) {
			void replaceState('', { sheets: page.state.sheets });
			return;
		}
		search.query = text;
		focusField = false;
		resultLeft = page.state.searchResult;
		search.from = undefined;
		void replaceState('', { sheets: page.state.sheets }).then(() => openSheet('search'));
	});

	$effect(() => {
		if (!isSheetOpen('exercise-add')) fabBox = undefined;
	});

	function openSearch(bar: HTMLElement) {
		focusField = true;
		resultLeft = undefined;
		search.open(bar);
	}

	async function openResult(exercise: Exercise) {
		const text = search.query;
		const path = resolve('/exercises/[id]', { id: exercise.id });
		leaving = true;
		await closeSheetsFrom('search');
		await replaceState('', { sheets: page.state.sheets, search: text, searchResult: path });
		await goto(path);
	}

	function startAdding(name: string, fab?: HTMLElement) {
		draftName = name;
		fabBox = fab?.getBoundingClientRect();
		void openSheet('exercise-add');
	}

	async function closeAll() {
		if (isSheetOpen('search')) await closeSheetsFrom('search');
		else await closeSheet();
	}

	async function add(draft: ExerciseDraft) {
		const result = await (await deviceExercises()).add(draft);
		if (!result.ok) return result.problem;
		await closeAll();
		search.query = '';
		await goto(resolve('/exercises/[id]', { id: result.id }));
	}

	async function open(exercise: Exercise) {
		await closeAll();
		await goto(resolve('/exercises/[id]', { id: exercise.id }));
	}
</script>

<Scaffold
	{title}
	{subtitle}
	{back}
	search={searchAppBar && searchable
		? { hint: search.hint, onclick: openSearch, attach: search.attach }
		: undefined}
	inert={isSheetOpen('search')}
	fab={canAdd ? fab : undefined}
>
	{#if !searchAppBar && searchable}<div class="bar" {@attach comeBackOnScrollUp}>
			<SearchBar hint={search.hint} onclick={openSearch} attach={search.attach} />
		</div>{/if}
	{@render children()}
</Scaffold>

{#snippet fab()}
	{#if !isSheetOpen('search')}
		<Fab label="Add Exercise" onclick={(button: HTMLButtonElement) => startAdding('', button)} />
	{/if}
{/snippet}

{#if isSheetOpen('search')}
	<SearchView
		hint={search.hint}
		bind:query={search.query}
		focus={focusField}
		{resultLeft}
		from={search.from}
		returnTo={search.returnTo}
		onclose={() => void closeSheet()}
	>
		{#if q}
			<SearchCount query={q} count={total} />
			{#if results.here.length}
				<section aria-label="On this page">
					{#each results.here as exercise (exercise.id)}
						<ExerciseRow {exercise} dim={exercise.archived} onopen={openResult} />
					{/each}
				</section>
			{/if}
			{#if results.elsewhere.length}
				<section aria-label="Elsewhere">
					<div class="label sec">Elsewhere</div>
					{#each results.elsewhere as exercise (exercise.id)}
						<ExerciseRow {exercise} onopen={openResult} />
					{/each}
				</section>
			{/if}
			{#if results.archived.length}
				<section aria-label="Archived">
					<div class="label sec">Archived</div>
					{#each results.archived as exercise (exercise.id)}
						<ExerciseRow {exercise} dim onopen={openResult} />
					{/each}
				</section>
			{/if}
			{#if canAdd && !exists}
				<div class="add">
					<TextButton onclick={() => startAdding(q)}>Add “{q}”</TextButton>
				</div>
			{/if}
		{/if}
	</SearchView>
{/if}

{#if isSheetOpen('exercise-add')}
	<ExerciseDialog {draftName} {exercises} growFrom={fabBox} onsave={add} onopen={open} />
{/if}

<style>
	.bar {
		position: sticky;
		top: calc(var(--top-bar-height) + var(--safe-top));
		z-index: 2;
		margin: 0 calc(-1 * var(--page-margin)) 8px;
		padding: 0 var(--page-margin) 16px;
	}
	.add {
		display: flex;
		justify-content: center;
		margin-top: 12px;
	}
</style>
