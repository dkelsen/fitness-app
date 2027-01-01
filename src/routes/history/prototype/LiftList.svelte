<script lang="ts">
	import { replaceState, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import EmptyCard from '#lib/components/EmptyCard.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import SearchView from '#lib/components/SearchView.svelte';
	import { exerciseCount } from '#lib/exercises/browse.js';
	import { normalizeName } from '#lib/exercises/exercises.js';
	import { searchExercises } from '#lib/exercises/search.js';
	import {
		cameByMenuTo,
		closeSheet,
		closeSheetsFrom,
		isSheetOpen,
		openSheet
	} from '#lib/navigation/navigation.js';
	import LiftRow from './LiftRow.svelte';
	import type { Lift } from './data.js';

	let { lifts }: { lifts: Lift[] } = $props();

	const HINT = 'Search Exercises';

	let query = $state('');
	let focusField = $state(true);
	let resultLeft = $state<string>();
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
	const searchable = $derived(lifts.map((lift) => ({ name: lift.name, archived: false, lift })));
	const results = $derived(searchExercises(searchable, q).found.map((hit) => hit.lift));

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

	function openSearch(from: HTMLElement) {
		barBox = from.getBoundingClientRect();
		query = '';
		focusField = true;
		resultLeft = undefined;
		void openSheet('search');
	}

	async function openResult(event: MouseEvent, lift: Lift) {
		event.preventDefault();
		const text = query;
		const path = resolve('/history/[slug]', { slug: lift.slug });
		leaving = true;
		await closeSheetsFrom('search');
		await replaceState('', { sheets: page.state.sheets, search: text, searchResult: path });
		await goto(path);
	}
</script>

<Scaffold
	title="Progress"
	search={lifts.length ? { hint: HINT, onclick: openSearch, attach: keepBar } : undefined}
	inert={isSheetOpen('search')}
>
	<div class="room">
		{#if lifts.length}
			<div>
				{#each lifts as lift (lift.slug)}
					<LiftRow {lift} />
				{/each}
			</div>
		{:else}
			<EmptyCard title="No Lifting Sessions yet" />
		{/if}
	</div>
</Scaffold>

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
				{#if results.length}
					<p class="lead">{exerciseCount(results.length)}</p>
				{:else}
					<div class="empty">
						<p class="title-small">No Exercise matches “{normalizeName(query)}”</p>
					</div>
				{/if}
			</div>
			<div>
				{#each results as lift (lift.slug)}
					<LiftRow {lift} onopen={openResult} />
				{/each}
			</div>
		{/if}
	</SearchView>
{/if}

<style>
	.room {
		padding-bottom: 56px;
	}
	.lead {
		margin-bottom: 8px;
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
</style>
