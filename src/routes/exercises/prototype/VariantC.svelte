<!--
	PROTOTYPE variant C, "One field at the thumb": a single "Search or add" field docked at the
	bottom, with a Filter button beside it. The list shows Recent first, then A–Z with letter
	headers. When nothing matches the typed name exactly, the top row offers to add it.
	Filtering is a sheet: Muscle Group, then Muscle. Tapping an Exercise pushes its page.
-->
<script lang="ts">
	import { openSheet, openSheetName, closeSheet } from '#lib/navigation/navigation.js';
	import Sheet from '#lib/components/Sheet.svelte';
	import Row from './Row.svelte';
	import {
		byName,
		groupOf,
		groups,
		lib,
		matches,
		muscles,
		sameName,
		type Exercise
	} from './data.svelte.js';

	let query = $state('');
	let filter = $state<string | undefined>(undefined); // a Muscle Group or a Muscle

	const live = $derived(lib.exercises.filter((e) => !e.archived).sort(byName));
	const inFilter = (e: Exercise) =>
		!filter ||
		(!!e.primary &&
			(e.primary === filter || (groups as string[]).includes(filter)) &&
			(e.primary === filter || groupOf(e.primary) === filter));
	const shown = $derived(live.filter((e) => inFilter(e) && matches(e, query)));
	const recent = $derived(query || filter ? [] : live.filter((e) => e.last).slice(0, 5));
	const letters = $derived.by(() => {
		const out: [string, Exercise[]][] = [];
		for (const e of shown) {
			const l = e.name[0].toUpperCase();
			if (out.at(-1)?.[0] !== l) out.push([l, []]);
			out.at(-1)![1].push(e);
		}
		return out;
	});
	const exact = $derived(query.trim() ? sameName(query) : undefined);
	const count = (f: string) =>
		live.filter((e) => e.primary && (e.primary === f || groupOf(e.primary) === f)).length;

	async function pick(f: string | undefined) {
		filter = f;
		await closeSheet();
	}
	function add() {
		lib.draftName = query.trim();
		void openSheet('proto-add');
	}
</script>

<div class="page">
	<main>
		<div class="label">{live.length} Exercises</div>
		{#if query.trim() && !exact}
			<button class="addrow" onclick={add}>+ Add “{query.trim()}” as a new Exercise</button>
		{/if}
		{#if recent.length}
			<div class="label sec">Recent</div>
			{#each recent as e (e.id)}<Row exercise={e} note={e.last?.date} />{/each}
		{/if}
		{#each letters as [l, list] (l)}
			<div class="label sec">{l}</div>
			{#each list as e (e.id)}<Row exercise={e} />{/each}
		{/each}
	</main>

	<div class="dock">
		{#if filter}
			<button class="active" onclick={() => (filter = undefined)}>{filter} ✕</button>
		{/if}
		<div class="field">
			<input type="search" bind:value={query} placeholder="Search or add…" />
			<button class="filter" class:on={!!filter} onclick={() => openSheet('proto-filter')}>
				Filter
			</button>
		</div>
	</div>

	{#if openSheetName() === 'proto-filter'}
		<Sheet label="Filter by Muscle">
			<div class="tree">
				<div class="label">Filter by Muscle</div>
				<button class="all" class:on={!filter} onclick={() => pick(undefined)}>
					All Exercises
				</button>
				{#each groups as g (g)}
					<button class="g" class:on={filter === g} onclick={() => pick(g)}>
						{g}<span>{count(g)}</span>
					</button>
					<div class="ms">
						{#each muscles[g] as m (m)}
							<button class:on={filter === m} onclick={() => pick(m)}>
								{m} <span>{count(m)}</span>
							</button>
						{/each}
					</div>
				{/each}
			</div>
		</Sheet>
	{/if}
</div>

<style>
	.page {
		display: flex;
		flex-direction: column;
		min-height: calc(100dvh - 76px);
	}
	.page > main {
		flex: 1;
	}
	main {
		padding: 52px 20px 20px;
	}
	.sec {
		margin-top: 20px;
	}
	.addrow {
		display: block;
		width: 100%;
		margin-top: 12px;
		padding: 14px;
		text-align: left;
		border: 1px dashed var(--accent);
		border-radius: var(--radius);
		color: var(--accent);
	}
	.dock {
		position: sticky;
		bottom: 0;
		padding: 10px 12px;
		background: var(--bg);
		border-top: 1px solid var(--line);
	}
	.field {
		display: flex;
		gap: 8px;
	}
	input {
		flex: 1;
		font: 17px var(--font-ui);
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		padding: 12px;
	}
	input:focus {
		outline: none;
		border-color: var(--accent);
	}
	.filter {
		padding: 0 14px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		color: var(--muted);
	}
	.filter.on,
	.on {
		color: var(--accent);
		border-color: var(--accent);
	}
	.active {
		margin-bottom: 8px;
		padding: 5px 10px;
		border: 1px solid var(--accent);
		border-radius: var(--radius);
		color: var(--accent);
		font-size: 14px;
	}
	.tree {
		max-height: 70dvh;
		overflow-y: auto;
	}
	.tree button {
		text-align: left;
	}
	.all,
	.g {
		display: flex;
		justify-content: space-between;
		width: 100%;
		margin-top: 12px;
		font-size: 22px;
		font-weight: 700;
	}
	.ms {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 14px;
		margin-top: 4px;
	}
	.ms button {
		color: var(--muted);
	}
	.ms .on {
		color: var(--accent);
	}
	span {
		font: 12px var(--font-num);
		color: var(--dim);
	}
</style>
