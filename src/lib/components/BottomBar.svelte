<!--
	The bar at the bottom of every page. ≡ is always on the left. On Home the rest stays
	empty (Start joins it in a later slice). Elsewhere it shows the page title.
-->
<script lang="ts">
	import { currentPage, openSheet, pages } from '#lib/navigation/navigation.js';
	import { authSession } from '#lib/auth/auth-session.svelte.js';
	import { syncStatus } from '#lib/device-store.js';
	import { showsDot } from '#lib/sync/status.js';
	import Dot from './Dot.svelte';

	const current = $derived(currentPage());
	// On Settings the dot is on the line that says why, so ≡ doesn't show it too.
	const dot = $derived(current !== 'settings' && showsDot($syncStatus, authSession.signedIn));
</script>

<div class="bar">
	<button
		class="menu"
		aria-label={dot ? "Menu, changes can't sync" : 'Menu'}
		onclick={() => openSheet('menu')}
	>
		≡
		{#if dot}<span class="corner"><Dot decorative /></span>{/if}
	</button>
	{#if current !== 'home'}
		<span class="title">{pages[current].title}</span>
	{/if}
</div>

<style>
	.bar {
		display: flex;
		gap: 8px;
		align-items: stretch;
		min-height: 76px;
		padding: 10px 12px calc(16px + env(safe-area-inset-bottom, 0px));
		border-top: 1px solid var(--line);
		background: var(--bg);
	}
	.menu {
		position: relative;
		flex: none;
		width: 56px;
		display: flex;
		align-items: center;
		justify-content: center;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		font-size: 22px;
	}
	.corner {
		position: absolute;
		top: 8px;
		right: 8px;
		display: flex;
	}
	.title {
		flex: 1;
		display: flex;
		align-items: center;
		padding: 0 8px;
		font-size: 17px;
		font-weight: 700;
	}
</style>
