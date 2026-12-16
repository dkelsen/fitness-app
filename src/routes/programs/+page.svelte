<!--
	PROTOTYPE (issue #12), throwaway: the Programs page. In-memory sample data
	(prototype/data.svelte.ts); a reload resets it. Swipe a Program left to Duplicate it,
	or to Delete it (Archive, once a Cycle has run it).
-->
<script lang="ts">
	import { flip } from 'svelte/animate';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import MessageSheet from '#lib/components/MessageSheet.svelte';
	import { closeSheet, openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import LockMessage from './prototype/LockMessage.svelte';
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
	let deleting = $state<Program | null>(null);

	/** Archive needs no question (it can be undone); Delete asks first. */
	function remove(prog: Program) {
		swiped = null;
		if (prog.used || store.cycleProgramId === prog.id) return removeProgram(prog);
		deleting = prog;
		void openSheet('proto-confirm');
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
			<SwipeRow id={prog.id} bind:open={swiped} width={192} ontap={() => open(prog)}>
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
					<button class="act del" onclick={() => remove(prog)}>
						{prog.used ? 'Archive' : 'Delete'}
					</button>
				{/snippet}
				<div class="row">
					<span class="name">{prog.name}</span>
					<span class="side">
						{#if store.cycleProgramId === prog.id}<span class="run">RUNNING</span>{/if}
						{prog.days.length} days · {prog.perWeek}/wk
					</span>
				</div>
			</SwipeRow>
		</div>
	{/each}
	<button class="row new" onclick={create}>+ New Program</button>
	{#if active.length}
		<p class="hint">
			Swipe a Program left to duplicate or delete it. Once a Cycle has run it, Delete becomes
			Archive, so its history stays.
		</p>
	{/if}
	{#if archived.length}
		<div class="label arch">Archived</div>
		{#each archived as prog (prog.id)}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- prototype -->
			<a class="row dim" href={href(prog.id)}>
				<span class="name">{prog.name}</span>
				<span class="side">{prog.days.length} days</span>
			</a>
		{/each}
	{/if}
</main>

<LockMessage />
{#if openSheetName() === 'proto-confirm' && deleting}
	{@const prog = deleting}
	<MessageSheet
		title="Delete {prog.name}?"
		text="Its {prog.days
			.length} Workout Days and their Exercises go with it. No Cycle has run it, so no history is lost."
	>
		<button class="btn" onclick={() => closeSheet()}>Cancel</button>
		<button
			class="btn danger"
			onclick={() => {
				removeProgram(prog);
				void closeSheet();
			}}
		>
			Delete
		</button>
	</MessageSheet>
{/if}

<style>
	main {
		padding: 24px 20px 100px;
	}
	.row {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		padding: 16px 0;
		text-decoration: none;
	}
	.item + .item,
	.row.dim + .row.dim {
		border-top: 1px solid var(--line);
	}
	.btn {
		padding: 12px 20px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
	}
	.btn.danger {
		background: var(--danger);
		border-color: var(--danger);
		color: var(--ink);
		font-weight: 600;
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
		border-top: 1px solid var(--line);
		font-size: 17px;
		font-weight: 500;
		color: var(--accent);
		text-align: left;
	}
</style>
