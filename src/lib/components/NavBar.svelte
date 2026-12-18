<!--
	The navigation bar at the bottom of every page: the top-level destinations from
	destinations.ts, each an icon with its label. The current one is lime. A tap on the
	current one scrolls the page to the top. A destination with a badge ('sync-problem':
	Settings) shows the red dot when changes can't sync, except while the Owner is on it,
	where the line that says why has it.
-->
<script lang="ts">
	import { currentPage, goToPage, type Page } from '#lib/navigation/navigation.js';
	import { destinations } from '#lib/navigation/destinations.js';
	import { authSession } from '#lib/auth/auth-session.svelte.js';
	import { syncStatus } from '#lib/device-store.js';
	import { showsDot } from '#lib/sync/status.js';
	import Dot from './Dot.svelte';
	import Icon from './Icon.svelte';

	const current = $derived(currentPage());
	const syncProblem = $derived(showsDot($syncStatus, authSession.signedIn));

	async function go(destination: Page) {
		const again = destination === current;
		await goToPage(destination);
		if (!again) return;
		// Reduced motion: jump to the top, no smooth scroll (motion-and-transitions.md rule 7).
		const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
		document
			.getElementById('page-scroll')
			?.scrollTo({ top: 0, behavior: reduce ? 'instant' : 'smooth' });
	}
</script>

<nav class="bar" aria-label="Main">
	{#each destinations as destination (destination.id)}
		{@const on = current === destination.id}
		<!-- A badge shows on the destination unless the Owner is on it: there the page says why. -->
		{@const flagged = !on && destination.badge === 'sync-problem' && syncProblem}
		<button
			class:on
			aria-current={on ? 'page' : undefined}
			aria-label={flagged ? `${destination.label}, changes can't sync` : undefined}
			onclick={() => void go(destination.id)}
		>
			<span class="pill">
				<Icon icon={destination.icon} />
				{#if flagged}<span class="corner"><Dot decorative /></span>{/if}
			</span>
			<span class="name">{destination.label}</span>
		</button>
	{/each}
</nav>

<style>
	.bar {
		display: flex;
		height: var(--nav-height);
		padding: 8px 4px calc(12px + var(--safe-bottom));
		border-top: 1px solid var(--line);
		background: var(--bg);
	}
	button {
		flex: 1;
		min-width: 48px;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 4px;
		color: var(--muted);
	}
	.pill {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 56px;
		height: 32px;
		border-radius: 16px;
	}
	.on {
		color: var(--accent);
	}
	.on .pill {
		background: var(--raised);
	}
	.corner {
		position: absolute;
		top: 4px;
		right: 12px;
		display: flex;
	}
	.name {
		font-size: 12px;
		font-weight: 500;
	}
	.on .name {
		font-weight: 700;
	}
</style>
