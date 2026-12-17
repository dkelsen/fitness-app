<!--
	The navigation bar at the bottom of every page: the five top-level destinations, each an
	icon with its label. The current one is lime. A tap on the current one scrolls the page
	to the top. When changes can't sync, Settings shows the red dot, except on Settings,
	where the line that says why has it.
-->
<script lang="ts">
	import { currentPage, goToPage, pages, type Page } from '#lib/navigation/navigation.js';
	import { authSession } from '#lib/auth/auth-session.svelte.js';
	import { syncStatus } from '#lib/device-store.js';
	import { showsDot } from '#lib/sync/status.js';
	import Dot from './Dot.svelte';

	const order: Page[] = ['home', 'programs', 'exercises', 'history', 'settings'];
	/** 24px icon paths, drawn with a 2px stroke. */
	const icons: Record<Page, string> = {
		home: 'M4 10.5 12 4l8 6.5V20h-5v-6H9v6H4z',
		programs: 'M6 4h12v16H6zM9 9h6M9 13h6M9 17h3',
		exercises: 'M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12',
		history: 'M12 7v5l3 2M4 12a8 8 0 1 0 2.3-5.6M4 4v3h3',
		settings:
			'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1'
	};

	const current = $derived(currentPage());
	const dot = $derived(current !== 'settings' && showsDot($syncStatus, authSession.signedIn));

	async function go(destination: Page) {
		const again = destination === current;
		await goToPage(destination);
		if (again) document.getElementById('page-scroll')?.scrollTo({ top: 0, behavior: 'smooth' });
	}
</script>

<nav class="bar" aria-label="Main">
	{#each order as destination (destination)}
		{@const on = current === destination}
		{@const flagged = destination === 'settings' && dot}
		<button
			class:on
			aria-current={on ? 'page' : undefined}
			aria-label={flagged ? `${pages[destination].title}, changes can't sync` : undefined}
			onclick={() => void go(destination)}
		>
			<span class="pill">
				<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
					<path d={icons[destination]} />
				</svg>
				{#if flagged}<span class="corner"><Dot decorative /></span>{/if}
			</span>
			<span class="name">{pages[destination].title}</span>
		</button>
	{/each}
</nav>

<style>
	.bar {
		display: flex;
		height: 76px;
		padding: 8px 4px 12px;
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
	svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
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
