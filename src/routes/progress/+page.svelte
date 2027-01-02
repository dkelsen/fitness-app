<script lang="ts">
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import EmptyCard from '#lib/components/EmptyCard.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import SearchView from '#lib/components/SearchView.svelte';
	import { deviceTraining } from '#lib/device-store.js';
	import { normalizeName } from '#lib/exercises/exercises.js';
	import SearchCount from '#lib/exercises/SearchCount.svelte';
	import { closeSheet, isSheetOpen, openSheet } from '#lib/navigation/navigation.js';
	import { searchProgress, type ProgressRow } from '#lib/training/training.js';

	const HINT = 'Search Exercises';

	let progress = $state<Readable<ProgressRow[] | undefined>>();
	let query = $state('');
	let barBox = $state<DOMRect>();
	let bar: HTMLButtonElement | undefined;

	const q = $derived(normalizeName(query));
	const results = $derived(searchProgress($progress ?? [], q));

	function keepBar(element: HTMLButtonElement) {
		bar = element;
		return () => {
			if (bar === element) bar = undefined;
		};
	}

	function openSearch(from: HTMLElement) {
		barBox = from.getBoundingClientRect();
		query = '';
		void openSheet('search');
	}

	onMount(async () => {
		const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
		progress = (await deviceTraining()).progress(timeZone).live();
	});
</script>

<Scaffold
	title="Progress"
	search={$progress?.length ? { hint: HINT, onclick: openSearch, attach: keepBar } : undefined}
	inert={isSheetOpen('search')}
>
	{#if $progress?.length}
		{@render list($progress)}
	{:else if $progress}
		<EmptyCard title="No Lifting Sessions yet" />
	{/if}
</Scaffold>

{#if isSheetOpen('search')}
	<SearchView
		hint={HINT}
		bind:query
		from={barBox}
		returnTo={() => bar}
		onclose={() => void closeSheet()}
	>
		{#if q}
			<SearchCount query={q} count={results.length} />
			{@render list(results)}
		{/if}
	</SearchView>
{/if}

{#snippet list(rows: ProgressRow[])}
	<ul>
		{#each rows as row (row.exerciseId)}
			<li class:archived={row.archived}>
				<span class="name">{row.name}</span>
				<span class="support">{row.archived ? `Archived · ${row.since}` : row.since}</span>
			</li>
		{/each}
	</ul>
{/snippet}

<style>
	ul {
		margin: 0 calc(-1 * var(--page-margin));
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 2px;
		min-height: 72px;
		padding: 12px var(--page-margin);
	}
	li + li {
		border-top: 1px solid var(--line);
	}
	.name {
		font-size: 17px;
		font-weight: 500;
		overflow-wrap: anywhere;
	}
	.support {
		font-size: 14px;
		color: var(--muted);
	}
	.archived .name {
		color: var(--muted);
	}
</style>
