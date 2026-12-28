<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { goToPage } from '#lib/navigation/navigation.js';
	import { app, seed, type Seed } from './state.svelte.js';

	const SEEDS: [Seed, string][] = [
		['none', 'No Cycle'],
		['mid', 'Mid-Cycle'],
		['progress', 'In progress']
	];

	let open = $state(false);

	function writeUrl() {
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- only the query changes
		void goto(`?seed=${app.seed}`, {
			shallow: true,
			replace: true,
			state: page.state
		});
	}

	async function pickSeed(name: Seed) {
		await goToPage('home');
		await seed(name);
		open = false;
		writeUrl();
	}
</script>

<div class="proto">
	<button class="toggle" aria-expanded={open} onclick={() => (open = !open)}>
		PROTOTYPE · round 6
		{open ? '▴' : '▾'}
	</button>
	{#if open}
		<div class="row">
			{#each SEEDS as [key, name] (key)}
				<button class:on={app.seed === key} onclick={() => void pickSeed(key)}>{name}</button>
			{/each}
		</div>
	{/if}
</div>

<style>
	.proto {
		flex: none;
		padding-top: var(--safe-top);
		background: #ff4fd8;
		color: #000;
		font: 12px var(--font-num);
	}
	.toggle {
		display: block;
		width: 100%;
		height: 24px;
	}
	.row {
		display: flex;
		gap: 4px;
		padding: 0 4px 4px;
	}
	.row button {
		flex: 1;
		min-height: 48px;
		border: 1px solid #000;
	}
	.row button.on {
		background: #000;
		color: #ff4fd8;
	}
</style>
