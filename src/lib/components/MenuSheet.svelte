<!--
	The ≡ menu: the four main pages in large type, Settings below in smaller type. When ≡
	shows the dot, Settings shows it too: Settings has the line that says why.
-->
<script lang="ts">
	import Sheet from './Sheet.svelte';
	import { currentPage, goToPage, type Page } from '#lib/navigation/navigation.js';
	import { authSession } from '#lib/auth/auth-session.svelte.js';
	import { syncStatus } from '#lib/device-store.js';
	import { showsDot } from '#lib/sync/status.js';
	import Dot from './Dot.svelte';

	// The right-hand text is placeholder state until the data exists.
	const big: { page: Page; label: string; note: string }[] = [
		{ page: 'home', label: 'Home', note: 'no Program' },
		{ page: 'programs', label: 'Programs', note: '0' },
		{ page: 'exercises', label: 'Exercises', note: '0' },
		{ page: 'history', label: 'History', note: '—' }
	];
	const current = $derived(currentPage());
	const dot = $derived(showsDot($syncStatus, authSession.signedIn));
</script>

<Sheet label="Menu">
	<nav>
		<div class="big">
			{#each big as item (item.page)}
				<button
					class:on={current === item.page}
					aria-current={current === item.page ? 'page' : undefined}
					onclick={() => goToPage(item.page)}
				>
					{item.label}<span class="note">{item.note}</span>
				</button>
			{/each}
		</div>
		<div class="small">
			<button
				class:on={current === 'settings'}
				aria-current={current === 'settings' ? 'page' : undefined}
				onclick={() => goToPage('settings')}
			>
				<span class="label">
					Settings{#if dot}<Dot />{/if}
				</span><span class="note">{authSession.signedIn ? 'SIGNED IN' : 'NOT SIGNED IN'}</span>
			</button>
		</div>
	</nav>
</Sheet>

<style>
	button {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		width: 100%;
		text-align: left;
	}
	.label {
		display: inline-flex;
		align-items: center;
		gap: 8px;
	}
	.on {
		color: var(--accent);
	}
	.note {
		font: 13px var(--font-num);
		color: var(--muted);
	}
	.big button {
		font-size: 40px;
		font-weight: 700;
		letter-spacing: -0.03em;
		line-height: 1.25;
	}
	.small {
		margin-top: 14px;
		padding-top: 12px;
		border-top: 1px solid var(--line);
	}
	.small button {
		font-size: 20px;
		font-weight: 500;
		padding: 6px 0;
	}
	.small button:not(.on) {
		color: var(--muted);
	}
	.small .note {
		font-size: 12px;
	}
</style>
