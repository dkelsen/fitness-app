<!--
	PROTOTYPE (issue #12), throwaway: the Programs page. In-memory sample data
	(prototype/data.svelte.ts); a reload resets it. Same list in every variant.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import PrototypeSwitcher from '#lib/components/PrototypeSwitcher.svelte';
	import {
		newProgram,
		store,
		VARIANT_NAMES,
		VARIANTS,
		withVariant
	} from './prototype/data.svelte.js';

	const active = $derived(store.programs.filter((p) => !p.archived));
	const archived = $derived(store.programs.filter((p) => p.archived));

	const href = (id: string) => withVariant(resolve('/programs') + '/' + id);

	async function create() {
		const prog = newProgram();
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- prototype
		await goto(href(prog.id));
	}
</script>

<main>
	<h1 class="title">Programs</h1>
	{#each active as prog (prog.id)}
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- prototype -->
		<a class="row" href={href(prog.id)}>
			<span class="name">{prog.name}</span>
			<span class="side">
				{#if store.cycleProgramId === prog.id}<span class="run">RUNNING</span>{/if}
				{prog.days.length} days · {prog.perWeek}/wk
			</span>
		</a>
	{/each}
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
<div class="dock">
	<button class="new" onclick={create}>+ New Program</button>
</div>

<PrototypeSwitcher variants={VARIANTS} names={VARIANT_NAMES} />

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
	.row + .row {
		border-top: 1px solid var(--line);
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
	.dock {
		position: sticky;
		bottom: 0;
		padding: 12px 20px;
		background: var(--bg);
	}
	.new {
		width: 100%;
		padding: 14px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		text-align: left;
		color: var(--accent);
	}
</style>
