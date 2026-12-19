<!--
	The snackbar (#lib/snackbar/snackbar.svelte.js): a message just above the navigation bar
	and above the page's FAB (an element with `data-fab`), so it covers neither. Only the
	snackbar moves: the FAB stays where it is and does not animate (snackbar.md rule 11).
	It has its action and a ✕; a swipe sideways or Esc also closes it.
	Screen readers hear it politely; focus stays where it is.
-->
<script lang="ts">
	import { page } from '$app/state';
	import {
		closeSnackbar,
		currentSnackbar,
		runSnackbarAction
	} from '#lib/snackbar/snackbar.svelte.js';

	const message = $derived(currentSnackbar());
	/** The FAB's height and its 16px gap, when the page has one. */
	let fab = $state(0);
	let offset = $state(0);
	let press: { id: number; x: number } | undefined;

	// The page's FAB can change with the page.
	$effect(() => {
		void page.url.pathname;
		void message;
		const element = document.querySelector('[data-fab]');
		fab = element ? element.getBoundingClientRect().height + 16 : 0;
	});

	function down(event: PointerEvent) {
		if ((event.target as Element).closest('button')) return;
		press = { id: event.pointerId, x: event.clientX };
		(event.currentTarget as Element).setPointerCapture(event.pointerId);
	}
	function move(event: PointerEvent) {
		if (press?.id === event.pointerId) offset = event.clientX - press.x;
	}
	function up(event: PointerEvent) {
		if (press?.id !== event.pointerId) return;
		press = undefined;
		const width = (event.currentTarget as HTMLElement).offsetWidth;
		if (Math.abs(offset) > width / 3) closeSnackbar();
		offset = 0;
	}
</script>

<div class="host" aria-live="polite" style:bottom="calc(var(--nav-height) + {fab + 8}px)">
	{#if message}
		{#key message.id}
			<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
			<div
				class="snackbar"
				role="status"
				style:transform={offset ? `translateX(${offset}px)` : undefined}
				style:opacity={offset ? 1 - Math.min(1, Math.abs(offset) / 300) : undefined}
				onpointerdown={down}
				onpointermove={move}
				onpointerup={up}
				onpointercancel={() => ((press = undefined), (offset = 0))}
				onkeydown={(event) => event.key === 'Escape' && closeSnackbar()}
			>
				<span class="text">{message.text}</span>
				{#if message.action}
					<button class="action" onclick={() => void runSnackbarAction()}>
						{message.action.label}
					</button>
				{/if}
				<button class="close" aria-label="Close message" onclick={() => closeSnackbar()}>✕</button>
			</div>
		{/key}
	{/if}
</div>

<style>
	.host {
		position: fixed;
		left: 8px;
		right: 8px;
		z-index: 5;
		pointer-events: none;
	}
	.snackbar {
		pointer-events: auto;
		display: flex;
		align-items: center;
		gap: 4px;
		min-height: 48px;
		padding: 0 4px 0 16px;
		border-radius: var(--radius);
		border: 1px solid var(--line);
		background: var(--raised);
		color: var(--ink);
		touch-action: pan-y;
		animation: expand var(--motion-effects-duration) var(--motion-effects);
	}
	.text {
		flex: 1;
		padding: 14px 0;
		font-size: 14px;
	}
	button {
		min-width: 48px;
		min-height: 48px;
		padding: 0 12px;
		font-size: 14px;
		font-weight: 700;
		color: inherit;
	}
	.action {
		color: var(--accent);
	}
	.close {
		color: var(--muted);
	}
	@keyframes expand {
		from {
			clip-path: inset(100% 0 0 0);
		}
		to {
			clip-path: inset(0 0 0 0);
		}
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
	/* Reduced motion: a short fade, no expand (motion-and-transitions.md rule 7). */
	@media (prefers-reduced-motion: reduce) {
		.snackbar {
			animation: fade var(--motion-reduced-duration) linear;
		}
	}
</style>
