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
	/** 24px icon paths, drawn with a 2px stroke. Settings has its own gear below. */
	const icons: Record<Exclude<Page, 'settings'>, string> = {
		home: 'M4 10.5 12 4l8 6.5V20h-5v-6H9v6H4z',
		programs: 'M6 4h12v16H6zM9 9h6M9 13h6M9 17h3',
		exercises: 'M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12',
		history: 'M12 7v5l3 2M4 12a8 8 0 1 0 2.3-5.6M4 4v3h3'
	};
	/**
	 * The gear: Material Symbols "settings", Outlined, weight 400, 24px (viewBox 0 -960 960
	 * 960). Source: https://fonts.google.com/icons?selected=Material+Symbols+Outlined:settings
	 * (Apache License 2.0). A filled outline whose line is 2px wide at 24px, as our strokes.
	 */
	const gear =
		'm370-80-16-128q-13-5-24.5-12T307-235l-119 50L78-375l103-78q-1-7-1-13.5v-27q0-6.5 1-13.5L78-585l110-190 119 50q11-8 23-15t24-12l16-128h220l16 128q13 5 24.5 12t22.5 15l119-50 110 190-103 78q1 7 1 13.5v27q0 6.5-2 13.5l103 78-110 190-118-50q-11 8-23 15t-24 12L590-80H370Zm70-80h79l14-106q31-8 57.5-23.5T639-327l99 41 39-68-86-65q5-14 7-29.5t2-31.5q0-16-2-31.5t-7-29.5l86-65-39-68-99 42q-22-23-48.5-38.5T533-694l-13-106h-79l-14 106q-31 8-57.5 23.5T321-633l-99-41-39 68 86 64q-5 15-7 30t-2 32q0 16 2 31t7 30l-86 65 39 68 99-42q22 23 48.5 38.5T427-266l13 106Zm42-180q58 0 99-41t41-99q0-58-41-99t-99-41q-59 0-99.5 41T342-480q0 58 40.5 99t99.5 41Zm-2-140Z';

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
				{#if destination === 'settings'}
					<svg class="filled" viewBox="0 -960 960 960" width="24" height="24" aria-hidden="true">
						<path d={gear} />
					</svg>
				{:else}
					<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
						<path d={icons[destination]} />
					</svg>
				{/if}
				{#if flagged}<span class="corner"><Dot decorative /></span>{/if}
			</span>
			<span class="name">{pages[destination].title}</span>
		</button>
	{/each}
</nav>

<style>
	.bar {
		display: flex;
		height: var(--nav-height);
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
	svg.filled {
		fill: currentColor;
		stroke: none;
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
