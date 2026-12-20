<script lang="ts">
	import {
		closeSnackbar,
		currentSnackbar,
		runSnackbarAction
	} from '#lib/snackbar/snackbar.svelte.js';
	import { fabHeight } from './fab.svelte.js';

	const message = $derived(currentSnackbar());
	const fab = $derived(fabHeight() ? fabHeight() + 16 : 0);
	let offset = $state(0);
	let press: { id: number; x: number } | undefined;

	function escape(event: KeyboardEvent) {
		if (event.key === 'Escape') closeSnackbar();
	}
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
			<div
				class="snackbar"
				role="status"
				style:transform={offset ? `translateX(${offset}px)` : undefined}
				style:opacity={offset ? 1 - Math.min(1, Math.abs(offset) / 300) : undefined}
				onpointerdown={down}
				onpointermove={move}
				onpointerup={up}
				onpointercancel={() => ((press = undefined), (offset = 0))}
			>
				<span class="text">{message.text}</span>
				{#if message.action}
					<button class="action" onclick={() => void runSnackbarAction()} onkeydown={escape}>
						{message.action.label}
					</button>
				{/if}
				<button
					class="close"
					aria-label="Close message"
					onclick={() => closeSnackbar()}
					onkeydown={escape}
				>
					✕
				</button>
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
	@media (prefers-reduced-motion: reduce) {
		.snackbar {
			animation: fade var(--motion-reduced-duration) linear;
		}
	}
</style>
