<!--
	PROTOTYPE variant A, "Search + chips": a search field and Muscle Group chips at the top,
	Muscle chips once a group is picked, a flat A–Z list, and a docked "+ New Exercise".
	Tapping an Exercise pushes its page.
-->
<script lang="ts">
	import { openSheet } from '#lib/navigation/navigation.js';
	import Row from './Row.svelte';
	import { byName, groupOf, groups, lib, matches, muscles, type Group } from './data.svelte.js';

	let query = $state('');
	let group = $state<Group | 'none' | undefined>(undefined);
	let muscle = $state<string | undefined>(undefined);
	let showArchived = $state(false);

	const live = $derived(lib.exercises.filter((e) => !e.archived).sort(byName));
	const archived = $derived(lib.exercises.filter((e) => e.archived).sort(byName));

	const primaryHits = $derived(
		live.filter((e) => {
			if (!matches(e, query)) return false;
			if (group === 'none') return !e.primary;
			if (muscle) return e.primary === muscle;
			if (group) return !!e.primary && groupOf(e.primary) === group;
			return true;
		})
	);
	const alsoHits = $derived(
		group && group !== 'none'
			? live.filter(
					(e) =>
						matches(e, query) &&
						!primaryHits.includes(e) &&
						e.secondary.some((s) => (muscle ? s === muscle : groupOf(s) === group))
				)
			: []
	);

	function pickGroup(g: Group | 'none') {
		group = group === g ? undefined : g;
		muscle = undefined;
	}
</script>

<div class="page">
	<div class="top">
		<input type="search" bind:value={query} placeholder="Search {live.length} Exercises" />
		<div class="chips">
			{#each groups as g (g)}
				<button class="chip" class:on={group === g} onclick={() => pickGroup(g)}>{g}</button>
			{/each}
			<button class="chip" class:on={group === 'none'} onclick={() => pickGroup('none')}>
				No Muscles
			</button>
		</div>
		{#if group && group !== 'none'}
			<div class="chips sub">
				{#each muscles[group] as m (m)}
					<button
						class="chip"
						class:on={muscle === m}
						onclick={() => (muscle = muscle === m ? undefined : m)}
					>
						{m}
					</button>
				{/each}
			</div>
		{/if}
	</div>

	<main>
		<div class="label count">{primaryHits.length} Exercises</div>
		{#each primaryHits as e (e.id)}<Row exercise={e} />{/each}
		{#if !primaryHits.length}
			<p class="none">
				No Exercise called “{query}”.
				<button
					onclick={() => {
						lib.draftName = query;
						void openSheet('proto-add');
					}}
				>
					+ Add it
				</button>
			</p>
		{/if}

		{#if alsoHits.length}
			<div class="label also">Also works {muscle ?? group} · {alsoHits.length}</div>
			{#each alsoHits as e (e.id)}<Row exercise={e} dim />{/each}
		{/if}

		{#if archived.length}
			<button class="archived" onclick={() => (showArchived = !showArchived)}>
				{showArchived ? 'Hide' : 'Show'} archived · {archived.length}
			</button>
			{#if showArchived}
				{#each archived as e (e.id)}<Row exercise={e} dim />{/each}
			{/if}
		{/if}
	</main>

	<div class="dock">
		<button
			onclick={() => {
				lib.draftName = query;
				void openSheet('proto-add');
			}}
		>
			+ New Exercise
		</button>
	</div>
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
	.top {
		position: sticky;
		top: 0;
		z-index: 2;
		background: var(--bg);
		padding: 52px 20px 8px;
		border-bottom: 1px solid var(--line);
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
	.chips {
		display: flex;
		gap: 6px;
		overflow-x: auto;
		margin-top: 10px;
		scrollbar-width: none;
	}
	.chip {
		flex: none;
		padding: 6px 10px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		font-size: 14px;
		color: var(--muted);
	}
	.chip.on {
		border-color: var(--accent);
		color: var(--accent);
		background: color-mix(in srgb, var(--accent) 10%, transparent);
	}
	.sub .chip {
		font-size: 13px;
	}
	main {
		padding: 12px 20px 20px;
	}
	.count {
		margin-bottom: 2px;
	}
	.also {
		margin-top: 24px;
	}
	.none {
		color: var(--muted);
	}
	.none button,
	.archived {
		color: var(--accent);
	}
	.archived {
		margin-top: 20px;
		font: 12px var(--font-num);
		text-transform: uppercase;
		letter-spacing: 0.1em;
	}
	.dock {
		position: sticky;
		bottom: 0;
		padding: 10px 20px;
		background: linear-gradient(transparent, var(--bg) 30%);
	}
	.dock button {
		width: 100%;
		padding: 14px;
		border-radius: var(--radius);
		background: var(--accent);
		color: var(--accent-ink);
		font-weight: 700;
	}
</style>
