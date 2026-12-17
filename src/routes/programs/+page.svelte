<!--
	PROTOTYPE (issue #12), throwaway: the Programs page. In-memory sample data
	(prototype/data.svelte.ts); a reload resets it. Swipe a Program left to Duplicate it,
	or to Delete it (Archive, once a Cycle has run it). The ⋮ on each row has the same actions
	and Rename. Delete and Archive happen at once, with Undo in a snackbar.
-->
<script lang="ts">
	import { flip } from 'svelte/animate';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import MoreButton from './prototype/MoreButton.svelte';
	import ProgramMenu from './prototype/ProgramMenu.svelte';
	import Snackbar from './prototype/Snackbar.svelte';
	import SwipeRow from './prototype/SwipeRow.svelte';
	import {
		duplicate,
		newProgram,
		removeProgram,
		store,
		type Program
	} from './prototype/data.svelte.js';

	const active = $derived(store.programs.filter((p) => !p.archived));
	const archived = $derived(store.programs.filter((p) => p.archived));

	const href = (id: string) => resolve('/programs') + '/' + id;

	let swiped = $state<string | null>(null);
	let menuFor = $state<Program | null>(null);

	function menu(prog: Program) {
		swiped = null;
		menuFor = prog;
		void openSheet('proto-item');
	}

	function open(prog: Program) {
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- prototype
		void goto(href(prog.id));
	}

	async function create() {
		const prog = newProgram();
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- prototype
		await goto(href(prog.id));
	}
</script>

<main>
	<h1 class="title">Programs</h1>
	{#each active as prog (prog.id)}
		<div class="item" animate:flip={{ duration: 200 }}>
			<SwipeRow
				id={prog.id}
				bind:open={swiped}
				width={192}
				ontap={() => open(prog)}
				onfull={() => removeProgram(prog)}
			>
				{#snippet actions()}
					<button
						class="act"
						onclick={() => {
							swiped = null;
							duplicate(prog);
						}}
					>
						Duplicate
					</button>
					<button
						class="act del"
						onclick={() => {
							swiped = null;
							removeProgram(prog);
						}}
					>
						{prog.used ? 'Archive' : 'Delete'}
					</button>
				{/snippet}
				<div class="row">
					<span class="main">
						<span class="name">{prog.name}</span>
						<span class="side">
							{#if store.cycleProgramId === prog.id}<span class="run">Running</span>{/if}
							{prog.days.length} Workout Days · {prog.perWeek}/week
						</span>
					</span>
				</div>
				{#snippet trailing()}
					<MoreButton label="More actions for {prog.name}" onclick={() => menu(prog)} />
				{/snippet}
			</SwipeRow>
		</div>
	{/each}
	<button class="new" onclick={create}>+ New Program</button>
	{#if active.length}
		<p class="hint">
			Swipe a Program left, or tap ⋮, to duplicate or delete it. Once a Cycle has run it, Delete
			becomes Archive, so its history stays.
		</p>
	{/if}
	{#if archived.length}
		<div class="label arch">Archived</div>
		{#each archived as prog (prog.id)}
			<div class="row dim">
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- prototype -->
				<a class="main" href={href(prog.id)}>
					<span class="name">{prog.name}</span>
					<span class="side">{prog.days.length} Workout Days</span>
				</a>
				<MoreButton label="More actions for {prog.name}" onclick={() => menu(prog)} />
			</div>
		{/each}
	{/if}
</main>

{#if openSheetName() === 'proto-item' && menuFor}
	<ProgramMenu prog={menuFor} />
{/if}
<Snackbar />

<style>
	main {
		padding: 24px 20px 20px;
	}
	.row {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 72px;
	}
	.main {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
		padding: 12px 0;
		text-decoration: none;
	}
	.item + .item,
	.row.dim + .row.dim {
		border-top: 1px solid var(--line);
	}
	.hint {
		font-size: 12px;
		color: var(--muted);
		margin: 0;
	}
	.name {
		font-size: 22px;
		font-weight: 600;
	}
	.dim .name {
		color: var(--muted);
	}
	.side {
		font: 12px var(--font-num);
		color: var(--muted);
		text-transform: uppercase;
	}
	.run {
		color: var(--accent);
		margin-right: 8px;
	}
	.arch {
		margin-top: 28px;
	}
	.new {
		width: 100%;
		min-height: 56px;
		border-top: 1px solid var(--line);
		font-size: 17px;
		font-weight: 500;
		color: var(--accent);
		text-align: left;
	}
</style>
