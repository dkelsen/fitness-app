<!--
	PROTOTYPE variant D, round 2: C's single "Search or add" field at the thumb, over B's tidy
	Muscle Groups index. The index lists the groups in large type, then All Exercises, Added by you
	and Archived. A group pushes its own level (back returns), listing Exercises under each
	Muscle. Typing searches every Exercise, archived ones last; when nothing has the typed
	name, the top row adds it. No separate "New Exercise" button. An Exercise opens as a page.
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
		sameName,
		type Group
	} from './data.svelte.js';

	// Round 6: D hides; variant E shows the Muscle names under each Muscle Group, to compare.
	let { names = false }: { names?: boolean } = $props();

	let query = $state('');
	const level = $derived(page.url.searchParams.get('group') ?? '');

	const live = $derived(lib.exercises.filter((e) => !e.archived).sort(byName));
	const archived = $derived(lib.exercises.filter((e) => e.archived).sort(byName));
	const mine = $derived(live.filter((e) => e.custom));
	const countIn = (g: Group) => live.filter((e) => e.primary && groupOf(e.primary) === g).length;

	const q = $derived(query.trim());
	const hits = $derived(q ? live.filter((e) => matches(e, q, true)) : []);
	const archivedHits = $derived(q ? archived.filter((e) => matches(e, q, true)) : []);
	const exact = $derived(q ? sameName(q) : undefined);

	const isGroup = (l: string): l is Group => (groups as string[]).includes(l);
	const lists: Record<string, { title: string; list: () => typeof live; dim?: boolean }> = {
		all: { title: 'All Exercises', list: () => live },
		mine: { title: 'Added by you', list: () => mine },
		archived: { title: 'Archived', list: () => archived, dim: true }
	};

	const plural = (n: number) => `${n} Exercise${n === 1 ? '' : 's'}`;
	function byLetter(list: typeof live): [string, typeof live][] {
		const out: [string, typeof live][] = [];
		for (const e of list) {
			const l = e.name[0].toUpperCase();
			if (out.at(-1)?.[0] !== l) out.push([l, []]);
			out.at(-1)![1].push(e);
		}
		return out;
	}

	function open(l: string) {
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- prototype
		void goto(`?variant=D&group=${l}`);
	}
	function add() {
		lib.draftName = q;
		void openSheet('proto-add');
	}
</script>

<div class="page">
	<main>
		{#if q}
			{#if !exact}
				<button class="addrow" onclick={add}>+ Add “{q}” as a new Exercise</button>
			{/if}
			<div class="label sec">{hits.length} found</div>
			{#each hits as e (e.id)}<Row exercise={e} />{/each}
			{#if archivedHits.length}
				<div class="label sec">Archived</div>
				{#each archivedHits as e (e.id)}<Row exercise={e} dim />{/each}
			{/if}
		{:else if !level}
			<div class="label">{live.length} Exercises</div>
			<div class="big">
				{#each groups as g (g)}
					<button onclick={() => open(g)}>
						<span class="g">{g}<span class="n">{countIn(g)}</span></span>
						{#if names}<span class="ms">{muscles[g].join(' · ')}</span>{/if}
					</button>
				{/each}
			</div>
			<div class="small">
				<button onclick={() => open('all')}>
					All Exercises<span class="n">{live.length}</span>
				</button>
				{#if mine.length}
					<button onclick={() => open('mine')}>
						Added by you<span class="n">{mine.length}</span>
					</button>
				{/if}
				{#if archived.length}
					<button onclick={() => open('archived')}>
						Archived<span class="n">{archived.length}</span>
					</button>
				{/if}
			</div>
		{:else if isGroup(level)}
			<div class="label">Muscle Group</div>
			<h1 class="title">{level}</h1>
			<p class="lead">{plural(countIn(level))}</p>
			{#each muscles[level] as m (m)}
				{@const own = live.filter((e) => e.primary === m)}
				{#if own.length}
					<section>
						<div class="label sec">{m} · {own.length}</div>
						{#each own as e (e.id)}<Row exercise={e} note="" />{/each}
					</section>
				{/if}
			{/each}
		{:else if lists[level]}
			{@const list = lists[level].list()}
			<div class="label">Exercises</div>
			<h1 class="title">{lists[level].title}</h1>
			<p class="lead">
				{plural(list.length)}{level === 'archived'
					? '. Hidden when picking Exercises; open one to restore it.'
					: ''}
			</p>
			{#each byLetter(list) as [l, part] (l)}
				<div class="label sec">{l}</div>
				{#each part as e (e.id)}<Row exercise={e} dim={lists[level].dim} />{/each}
			{/each}
		{/if}
	</main>

	<div class="dock">
		<input type="search" bind:value={query} placeholder="Search or add…" />
	</div>
</div>

<style>
	.page {
		display: flex;
		flex-direction: column;
		min-height: calc(100dvh - 76px);
	}
	main {
		flex: 1;
		padding: 52px 20px 20px;
	}
	.big {
		margin-top: 8px;
	}
	.big button {
		flex-direction: column;
		align-items: stretch !important;
		padding: 7px 0;
	}
	.g {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		font: inherit;
		color: var(--ink);
	}
	.ms {
		margin-top: 2px;
		font: 13px var(--font-ui);
		letter-spacing: 0;
		color: var(--muted);
	}
	.n {
		font: 600 14px var(--font-num);
		color: var(--accent);
	}
	.small .n {
		font-weight: 400;
		color: var(--muted);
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
		font-size: 34px;
		font-weight: 700;
		letter-spacing: -0.03em;
		line-height: 1.15;
	}
	span {
		font: 13px var(--font-num);
		color: var(--muted);
	}
	.small {
		margin-top: 16px;
		padding-top: 12px;
		border-top: 1px solid var(--line);
	}
	.small button {
		font-size: 20px;
		font-weight: 500;
		padding: 6px 0;
		color: var(--muted);
	}
	.sec {
		margin-top: 20px;
	}
	section .sec,
	main > .sec {
		color: var(--accent);
	}
	.addrow {
		display: block;
		width: 100%;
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
	input {
		width: 100%;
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
</style>
