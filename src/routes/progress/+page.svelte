<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import EmptyCard from '#lib/components/EmptyCard.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { deviceTraining } from '#lib/device-store.js';
	import type { ProgressRow } from '#lib/training/training.js';

	let progress = $state<Readable<ProgressRow[] | undefined>>();

	onMount(async () => {
		const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
		progress = (await deviceTraining()).progress(timeZone).live();
	});
</script>

<Scaffold title="Progress">
	{#if $progress?.length}
		<ul>
			{#each $progress as row (row.exerciseId)}
				<li class:archived={row.archived}>
					<a class="state-layer" href={resolve('/progress/[id]', { id: row.exerciseId })}>
						<span class="name">{row.name}</span>
						<span class="support">{row.archived ? `Archived · ${row.since}` : row.since}</span>
					</a>
				</li>
			{/each}
		</ul>
	{:else if $progress}
		<EmptyCard title="No Lifting Sessions yet" />
	{/if}
</Scaffold>

<style>
	ul {
		margin: 0 calc(-1 * var(--page-margin));
		padding: 0;
		list-style: none;
	}
	a {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 2px;
		min-height: 72px;
		padding: 12px var(--page-margin);
		color: inherit;
		text-decoration: none;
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
