<script lang="ts">
	import { goto, replaceState } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Snippet } from 'svelte';
	import Fab from '#lib/components/Fab.svelte';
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
	import { normalizeName, sameName, type Exercise, type ExerciseDraft } from './exercises.js';
	import { exerciseCount } from './browse.js';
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

	const HINT = 'Search Exercises';

	const exercises = $derived(loaded ?? []);
	const searchable = $derived(!loaded || loaded.some(onPage));

	let query = $state('');
	let focusField = $state(true);
	let resultLeft = $state<string>();
	let draftName = $state('');
	let fabBox = $state<DOMRect>();
	let barBox = $state<DOMRect>();
	let leaving = false;
	let bar: HTMLButtonElement | undefined;

	function keepBar(element: HTMLButtonElement) {
		bar = element;
		return () => {
			if (bar === element) bar = undefined;
		};
	}

	const q = $derived(normalizeName(query));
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
		query = text;
		focusField = false;
		resultLeft = page.state.searchResult;
		barBox = undefined;
		void replaceState('', { sheets: page.state.sheets }).then(() => openSheet('search'));
	});

	$effect(() => {
		if (!isSheetOpen('exercise-add')) fabBox = undefined;
	});

	function openSearch(bar: HTMLElement) {
		barBox = bar.getBoundingClientRect();
		query = '';
		focusField = true;
		resultLeft = undefined;
		void openSheet('search');
	}

	async function openResult(exercise: Exercise) {
		const text = query;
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
		query = '';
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
		? { hint: HINT, onclick: openSearch, attach: keepBar }
		: undefined}
	inert={isSheetOpen('search')}
	fab={canAdd ? fab : undefined}
>
	{#if !searchAppBar && searchable}<div class="bar" {@attach comeBackOnScrollUp}>
			<SearchBar hint={HINT} onclick={openSearch} attach={keepBar} />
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
		hint={HINT}
		bind:query
		focus={focusField}
		{resultLeft}
		from={barBox}
		returnTo={() => bar}
		onclose={() => void closeSheet()}
	>
		{#if q}
			<div role="status">
				{#if total}
					<p class="lead">{exerciseCount(total)}</p>
				{:else}
					<div class="empty">
						<p class="title-small">No Exercise matches “{q}”</p>
					</div>
				{/if}
			</div>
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
				<button class="text-btn" onclick={() => startAdding(q)}>Add “{q}”</button>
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
		z-index: 1;
		margin: 0 calc(-1 * var(--page-margin)) 16px;
		padding: 0 var(--page-margin) 8px;
		background: var(--bg);
		transition:
			transform var(--motion-spatial-fast) var(--motion-spatial),
			background-color var(--motion-effects-fast-duration) var(--motion-effects-fast);
	}
	.bar:global(.pinned) {
		background: var(--surface-container);
	}
	.bar:global(.away) {
		transform: translateY(calc(-100% - 1px));
		transition-duration: var(--motion-exit-duration), var(--motion-effects-fast-duration);
		transition-timing-function: var(--motion-exit), var(--motion-effects-fast);
	}
	@media (prefers-reduced-motion: reduce) {
		.bar {
			transition: none;
		}
	}
	.empty {
		padding: 40px 0 8px;
		text-align: center;
		color: var(--muted);
	}
	.empty p {
		margin: 0;
	}
	.title-small {
		font-size: 18px;
		font-weight: 700;
		color: var(--ink);
	}
	.text-btn {
		display: block;
		min-height: 48px;
		margin: 12px auto 0;
		padding: 0 16px;
		border-radius: var(--radius);
		color: var(--accent);
		font-weight: 700;
	}
</style>
