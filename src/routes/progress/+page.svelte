<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import EmptyCard from '#lib/components/EmptyCard.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { listKeys } from '#lib/components/list-keys.js';
	import SearchView from '#lib/components/SearchView.svelte';
	import { deviceTraining, deviceTimeZone } from '#lib/device-store.js';
	import { normalizeName } from '#lib/exercises/exercises.js';
	import SearchCount from '#lib/exercises/SearchCount.svelte';
	import { SearchViewState } from '#lib/exercises/search-view-state.svelte.js';
	import { closeSheet, isSheetOpen } from '#lib/navigation/navigation.js';
	import { isPlainClick } from '#lib/navigation/plain-click.js';
	import { shownView } from '#lib/shown-view.svelte.js';
	import { searchProgress, type ProgressRow, type TrainingLog } from '#lib/training/training.js';
	import ProgressLine from './ProgressLine.svelte';

	const search = new SearchViewState();

	let training = $state.raw<TrainingLog>();
	const progress = shownView(() => training?.progress(deviceTimeZone()).live());

	const q = $derived(normalizeName(search.query));
	const results = $derived(searchProgress(progress.value ?? [], q));

	$effect(search.reopenOnBack);

	function openResult(event: MouseEvent, path: string) {
		if (!isPlainClick(event)) return;
		event.preventDefault();
		void search.openResult(path);
	}

	onMount(async () => {
		training = await deviceTraining();
	});
</script>

<Scaffold
	title="Progress"
	search={progress.value?.length
		? { hint: search.hint, onclick: search.open, attach: search.attach }
		: undefined}
	inert={isSheetOpen('search')}
>
	{#if progress.value?.length}
		{@render list(progress.value)}
	{:else if progress.value}
		<EmptyCard title="No Lifting Sessions yet" />
	{/if}
</Scaffold>

{#if isSheetOpen('search')}
	<SearchView
		hint={search.hint}
		bind:query={search.query}
		focus={search.focus}
		resultLeft={search.resultLeft}
		from={search.from}
		returnTo={search.returnTo}
		onclose={() => void closeSheet()}
	>
		{#if q}
			<SearchCount query={q} count={results.length} />
			{@render list(results, openResult)}
		{/if}
	</SearchView>
{/if}

{#snippet list(rows: ProgressRow[], onopen?: (event: MouseEvent, path: string) => void)}
	<ul>
		{#each rows as row (row.exerciseId)}
			{@const path = resolve('/progress/[id]', { id: row.exerciseId })}
			<li class="progress-row" class:archived={row.archived} {@attach listKeys('.progress-row')}>
				<a class="state-layer" href={path} onclick={(event) => onopen?.(event, path)}>
					<span class="text">
						<span class="name">{row.name}</span>
						<span class="support">{row.archived ? `Archived · ${row.since}` : row.since}</span>
					</span>
					<span class="line">
						<ProgressLine line={row.line} />
					</span>
				</a>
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
	a {
		display: flex;
		align-items: center;
		gap: var(--space-sm);
		min-height: 72px;
		padding: var(--space-sm) var(--page-margin);
		color: inherit;
		text-decoration: none;
	}
	li + li {
		border-top: 1px solid var(--line);
	}
	.text {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}
	.line {
		display: flex;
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
	.archived .line {
		opacity: 0.4;
	}
</style>
