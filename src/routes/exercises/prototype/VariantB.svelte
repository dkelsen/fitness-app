<!--
	PROTOTYPE variant B, "Muscle Groups first": the page opens on the Muscle Groups in large
	type, like the menu. A group pushes its own level (back returns), listing Exercises under
	each Muscle. Search spans everything, Muscles too. An Exercise opens in a sheet, so the
	list stays put.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { openSheet } from '#lib/navigation/navigation.js';
	import Row from './Row.svelte';
	import {
		byName,
		groupOf,
		groups,
		lib,
		matches,
		muscles,
		type Exercise,
		type Group
	} from './data.svelte.js';

	let query = $state('');
	const group = $derived(page.url.searchParams.get('group') as Group | 'none' | 'all' | null);

	const live = $derived(lib.exercises.filter((e) => !e.archived).sort(byName));
	const archived = $derived(lib.exercises.filter((e) => e.archived).sort(byName));
	const countIn = (g: Group) => live.filter((e) => e.primary && groupOf(e.primary) === g).length;
	const noMuscles = $derived(live.filter((e) => !e.primary));
	const hits = $derived(query.trim() ? live.filter((e) => matches(e, query, true)) : []);

	function open(g: string) {
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- prototype
		void goto(`?variant=B&group=${g}`);
	}
	function view(e: Exercise) {
		lib.selected = e.id;
		void openSheet('proto-view');
	}
	function add() {
		lib.draftName = query;
		void openSheet('proto-add');
	}
</script>

<main>
	{#if !group}
		<input type="search" bind:value={query} placeholder="Search names and Muscles" />
		{#if query.trim()}
			<div class="label sec">{hits.length} found</div>
			{#each hits as e (e.id)}<Row exercise={e} onpick={view} />{/each}
			<button class="addrow" onclick={add}>+ Add “{query.trim()}”</button>
		{:else}
			<div class="big">
				{#each groups as g (g)}
					<button onclick={() => open(g)}>{g}<span>{countIn(g)}</span></button>
				{/each}
			</div>
			<div class="small">
				<button onclick={() => open('all')}>All A–Z<span>{live.length}</span></button>
				{#if noMuscles.length}
					<button onclick={() => open('none')}>
						No Muscles yet<span>{noMuscles.length}</span>
					</button>
				{/if}
				{#if archived.length}
					<button onclick={() => open('archived')}>Archived<span>{archived.length}</span></button>
				{/if}
				<button class="new" onclick={add}>+ New Exercise</button>
			</div>
		{/if}
	{:else if group === 'all' || group === 'none' || (group as string) === 'archived'}
		<div class="label">Exercises</div>
		<h1 class="title">
			{group === 'all' ? 'All A–Z' : group === 'none' ? 'No Muscles yet' : 'Archived'}
		</h1>
		{#each group === 'all' ? live : group === 'none' ? noMuscles : archived as e (e.id)}
			<Row exercise={e} onpick={view} />
		{/each}
	{:else}
		<div class="label">Muscle Group</div>
		<h1 class="title">{group}</h1>
		{#each muscles[group] as m (m)}
			{@const own = live.filter((e) => e.primary === m)}
			{@const also = live.filter(
				(e) => e.secondary.includes(m) && groupOf(e.primary ?? '') !== group
			)}
			<section>
				<div class="label sec">{m} · {own.length}</div>
				{#each own as e (e.id)}<Row
						exercise={e}
						onpick={view}
						note={e.secondary.length ? '+ ' + e.secondary.length : ''}
					/>{/each}
				{#if also.length}
					<details>
						<summary>Also works {m.toLowerCase()} · {also.length}</summary>
						{#each also as e (e.id)}<Row exercise={e} onpick={view} dim />{/each}
					</details>
				{/if}
			</section>
		{/each}
	{/if}
</main>

<style>
	main {
		padding: 52px 20px 24px;
	}
	input {
		width: 100%;
		font: 17px var(--font-ui);
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		padding: 11px 12px;
	}
	input:focus {
		outline: none;
		border-color: var(--accent);
	}
	.big {
		margin-top: 16px;
	}
	.big button,
	.small button {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		width: 100%;
		text-align: left;
	}
	.big button {
		font-size: 40px;
		font-weight: 700;
		letter-spacing: -0.03em;
		line-height: 1.25;
	}
	span {
		font: 13px var(--font-num);
		color: var(--muted);
	}
	.small {
		margin-top: 14px;
		padding-top: 12px;
		border-top: 1px solid var(--line);
	}
	.small button {
		font-size: 20px;
		font-weight: 500;
		padding: 6px 0;
		color: var(--muted);
	}
	.small .new,
	.addrow {
		color: var(--accent);
	}
	.addrow {
		padding: 14px 0;
	}
	.sec {
		margin-top: 22px;
		color: var(--accent);
	}
	summary {
		padding: 10px 0;
		font: 12px var(--font-num);
		color: var(--muted);
		text-transform: uppercase;
		letter-spacing: 0.08em;
		cursor: pointer;
	}
</style>
