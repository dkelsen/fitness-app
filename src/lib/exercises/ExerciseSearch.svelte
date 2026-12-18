<!--
	A page of Exercises with Material 3 search and, where adding makes sense, a FAB.
	- The page is a Scaffold: the top app bar with `title` (and ← on a sub-page), then the
	  search bar ("Search Exercises") at the top of the content. With `searchAppBar` (a home
	  page where search is key), the search bar is the top app bar itself and the title is
	  for screen readers only. A tap opens search full screen. Typing searches every Exercise by name (abbreviations, prefixes, one
	  typo), best first: the page's own matches, then the others not Archived ("Elsewhere"),
	  then Archived ones. Back, ← and Esc close search.
	- A result opens its Exercise's page. Back from that page opens search again with the same
	  text: the page's history entry keeps the text (`page.state.search`).
	- Unless an Exercise has the typed name, search offers "Add “…”" (the empty state when
	  nothing matches, else the last row). It opens the add dialog with the name filled in.
	- The FAB ("Add Exercise") opens the add dialog empty; the dialog grows out of it.
	After a save, the new Exercise's page opens.
-->
<script lang="ts">
	import { goto, replaceState } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Snippet } from 'svelte';
	import Fab from '#lib/components/Fab.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import SearchBar from '#lib/components/SearchBar.svelte';
	import SearchView from '#lib/components/SearchView.svelte';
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
	import { searchInList } from './search.js';

	let {
		exercises,
		onPage,
		canAdd = true,
		title,
		subtitle,
		back = false,
		searchAppBar = false,
		children
	}: {
		/** Every Exercise on the Device. */
		exercises: readonly Exercise[];
		/** Whether the page lists `exercise`. */
		onPage: (exercise: Exercise) => boolean;
		/** Whether the page may add an Exercise: the FAB and "Add “…”" in search. */
		canAdd?: boolean;
		/** The page title, in the top app bar. */
		title: string;
		/** The line under the title (TopAppBar). */
		subtitle?: string;
		/** A sub-page: the top app bar shows ←. */
		back?: boolean;
		/** The search bar is the top app bar (M3 search app bar), not under it. */
		searchAppBar?: boolean;
		/** The page's own content, under the search bar. */
		children: Snippet;
	} = $props();

	const HINT = 'Search Exercises';

	let query = $state('');
	/** Whether the field takes the cursor when search opens. */
	let focusField = $state(true);
	let draftName = $state('');
	/** The FAB's box while the add dialog it opened is open. */
	let fabBox = $state<DOMRect>();
	/** The search bar's box when a tap opened search: search grows out of it. */
	let barBox = $state<DOMRect>();
	/** Set while leaving for a result's page, so search does not open again here. */
	let leaving = false;

	const q = $derived(normalizeName(query));
	const results = $derived(searchInList(exercises, q, onPage));
	const total = $derived(results.here.length + results.elsewhere.length + results.archived.length);
	const exists = $derived(!!q && !!sameName(q, exercises));

	// Back from a result's page lands on this page's entry with the text: open search again,
	// with the results showing and the keyboard down.
	$effect(() => {
		const text = page.state.search;
		const byMenu = cameByMenuTo(page.url.pathname);
		if (text === undefined || leaving || isSheetOpen('search')) return;
		// A pick in the navigation bar shows the page as it starts, without search.
		if (byMenu) {
			void replaceState('', { sheets: page.state.sheets });
			return;
		}
		query = text;
		focusField = false;
		barBox = undefined;
		void replaceState('', { sheets: page.state.sheets }).then(() => openSheet('search'));
	});

	// Once the add dialog closes, it no longer grows out of the FAB.
	$effect(() => {
		if (!isSheetOpen('exercise-add')) fabBox = undefined;
	});

	function openSearch(bar: HTMLElement) {
		barBox = bar.getBoundingClientRect();
		query = '';
		focusField = true;
		void openSheet('search');
	}

	/** A tap on a result: leave search, keep its text on this page's entry, open the page. */
	async function openResult(event: MouseEvent) {
		const link = (event.target as Element).closest('a[href]');
		if (!link || event.defaultPrevented || event.button !== 0) return;
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		const href = link.getAttribute('href') ?? '';
		const text = query;
		leaving = true;
		await closeSheetsFrom('search');
		await replaceState('', { sheets: page.state.sheets, search: text });
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- a resolved link on a row
		await goto(href);
	}

	function startAdding(name: string, fab?: HTMLElement) {
		draftName = name;
		fabBox = fab?.getBoundingClientRect();
		void openSheet('exercise-add');
	}

	/** Closes the add dialog, and search under it if it is open. */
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

	/** "Already have it?": leaves the add dialog for that Exercise's page. */
	async function open(exercise: Exercise) {
		await closeAll();
		await goto(resolve('/exercises/[id]', { id: exercise.id }));
	}
</script>

<!-- Under focused search, the page is out of reach and out of the screen reader's view. -->
<Scaffold
	{title}
	{subtitle}
	{back}
	search={searchAppBar ? { hint: HINT, onclick: openSearch } : undefined}
	inert={isSheetOpen('search')}
	fab={canAdd ? fab : undefined}
>
	{#if !searchAppBar}<div class="bar"><SearchBar hint={HINT} onclick={openSearch} /></div>{/if}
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
		from={barBox}
		onclose={() => void closeSheet()}
	>
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
		<div onclick={openResult}>
			{#if q}
				<!-- One live region for both: the count, or the one "No Exercise matches" message. -->
				<div role="status">
					{#if total}
						<div class="label sec">{total} found</div>
					{:else}
						<div class="empty">
							<p class="title-small">No Exercise matches “{q}”</p>
						</div>
					{/if}
				</div>
				{#if results.here.length}
					<section aria-label="On this page">
						{#each results.here as exercise (exercise.id)}
							<ExerciseRow {exercise} dim={exercise.archived} />
						{/each}
					</section>
				{/if}
				{#if results.elsewhere.length}
					<section aria-label="Elsewhere">
						<div class="label sec">Elsewhere</div>
						{#each results.elsewhere as exercise (exercise.id)}<ExerciseRow {exercise} />{/each}
					</section>
				{/if}
				{#if results.archived.length}
					<section aria-label="Archived">
						<div class="label sec">Archived</div>
						{#each results.archived as exercise (exercise.id)}<ExerciseRow {exercise} dim />{/each}
					</section>
				{/if}
				{#if canAdd && !exists}
					<button class="text-btn" onclick={() => startAdding(q)}>Add “{q}”</button>
				{/if}
			{/if}
		</div>
	</SearchView>
{/if}

{#if isSheetOpen('exercise-add')}
	<ExerciseDialog {draftName} {exercises} growFrom={fabBox} onsave={add} onopen={open} />
{/if}

<style>
	.bar {
		margin-bottom: 24px;
	}
	.sec {
		margin-top: 20px;
		color: var(--accent);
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
