<script lang="ts">
	import { CLOSE_ICON } from './icons.js';
	import {
		closeSnackbar,
		currentSnackbar,
		runSnackbarAction
	} from '#lib/snackbar/snackbar.svelte.js';
	import { navCovered } from './cover.svelte.js';
	import { fabHeight } from './fab.svelte.js';
	import { fitLines } from './fit-text.js';
	import IconButton from './IconButton.svelte';
	import { exit } from './motion.js';
	import { dockSnackbar } from './snackbar-height.svelte.js';

	let { fallback }: { fallback?: () => HTMLElement | undefined } = $props();

	const message = $derived(currentSnackbar());
	const settled = currentSnackbar()?.id;
	const floor = $derived.by(() => {
		if (navCovered()) return 'var(--safe-bottom)';
		const fab = fabHeight();
		return fab ? `var(--nav-height) + ${fab}px + var(--fab-gap)` : 'var(--nav-height)';
	});
	const parts = $derived.by(() => {
		const text = message?.text ?? '';
		const subject = message?.subject;
		return subject && text.startsWith(subject)
			? { subject, outcome: text.slice(subject.length) }
			: { subject: text, outcome: '' };
	});
	let animate = $state(false);
	$effect(() => {
		navCovered();
		animate = false;
		let frame = requestAnimationFrame(() => {
			frame = requestAnimationFrame(() => (animate = true));
		});
		return () => cancelAnimationFrame(frame);
	});
	let offset = $state(0);
	let press: { id: number; x: number } | undefined;
	let before: HTMLElement | undefined;

	function focusin(event: FocusEvent & { currentTarget: HTMLElement }) {
		const from = event.relatedTarget;
		const inside = from instanceof Node && event.currentTarget.contains(from);
		if (from instanceof HTMLElement && from !== document.body && !inside) before = from;
	}
	function giveFocusBack({ currentTarget }: Event) {
		const snackbar = (currentTarget as Element).closest('.snackbar');
		if (!snackbar?.contains(document.activeElement)) return;
		const to = before?.isConnected ? before : fallback?.();
		before = undefined;
		to?.focus();
	}
	function close(event: Event) {
		giveFocusBack(event);
		closeSnackbar();
	}
	function act(event: Event) {
		giveFocusBack(event);
		void runSnackbarAction();
	}
	function escape(event: KeyboardEvent) {
		if (event.key === 'Escape') close(event);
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

<div
	class="host"
	class:animate
	role="status"
	aria-live="polite"
	style:bottom="calc({floor} + var(--snackbar-gap))"
>
	{#if message}
		{#key message.id}
			<div
				class="snackbar"
				class:settled={message.id === settled}
				role="presentation"
				style:transform={offset ? `translateX(${offset}px)` : undefined}
				style:opacity={offset ? 1 - Math.min(1, Math.abs(offset) / 300) : undefined}
				onpointerdown={down}
				onpointermove={move}
				onpointerup={up}
				onpointercancel={() => ((press = undefined), (offset = 0))}
				onfocusin={focusin}
				out:exit|global={{ skip: () => !!currentSnackbar() }}
				{@attach dockSnackbar}
			>
				<div class="message">
					<span class="text">
						<span class="visually-hidden">{message.text}</span>
						<span class="shown" aria-hidden="true" {@attach fitLines(parts.subject, parts.outcome)}
						></span>
					</span>
					{#if message.action}
						<button class="action" onclick={act} onkeydown={escape}>
							{message.action.label}
						</button>
					{/if}
					<IconButton
						label="Close message"
						icon={CLOSE_ICON}
						muted
						tip="above"
						align="end"
						onclick={close}
						onkeydown={escape}
					/>
				</div>
			</div>
		{/key}
	{/if}
</div>

<style>
	.host {
		position: fixed;
		left: calc(var(--snackbar-gap) + var(--safe-left));
		right: calc(var(--snackbar-gap) + var(--safe-right));
		z-index: 5;
		pointer-events: none;
	}
	.host.animate {
		transition: bottom var(--motion-spatial-default) var(--motion-spatial);
	}
	:global(:root[data-transition]:not([data-page-in])) .host {
		view-transition-name: snackbar;
	}
	:global(:root[data-page-in='forward']) .host {
		animation: var(--motion-spatial-default) var(--motion-spatial) both snackbar-from-right;
	}
	:global(:root[data-page-in='back']) .host {
		animation: var(--motion-spatial-default) var(--motion-spatial) both snackbar-from-left;
	}
	@keyframes snackbar-from-right {
		from {
			margin-left: var(--page-slide);
			margin-right: calc(-1 * var(--page-slide));
		}
	}
	@keyframes snackbar-from-left {
		from {
			margin-left: calc(-1 * var(--page-slide));
			margin-right: var(--page-slide);
		}
	}
	.snackbar {
		pointer-events: auto;
		touch-action: pan-y;
		animation: expand var(--motion-spatial-fast) var(--motion-spatial);
	}
	.snackbar.settled {
		animation: none;
	}
	:global(:root[data-page-in]) .snackbar {
		animation:
			expand var(--motion-spatial-fast) var(--motion-spatial),
			no-taps-while-page-hides var(--motion-fade-out-duration) linear;
	}
	:global(:root[data-page-in]) .snackbar.settled {
		animation: no-taps-while-page-hides var(--motion-fade-out-duration) linear;
	}
	.message {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 48px;
		padding: 0 4px 0 16px;
		border-radius: var(--radius);
		border: 1px solid var(--line);
		background: var(--raised);
		color: var(--ink);
	}
	.text {
		flex: 1;
		min-width: 0;
		margin: 14px 0;
		font-size: 14px;
	}
	.shown {
		display: block;
		overflow-wrap: anywhere;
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
	@keyframes expand {
		from {
			mask: linear-gradient(black, black) bottom / 100% 0 no-repeat;
		}
		to {
			mask: linear-gradient(black, black) bottom / 100% 100% no-repeat;
		}
	}
	@keyframes no-taps-while-page-hides {
		from,
		to {
			pointer-events: none;
		}
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.host.animate {
			transition: none;
		}
		:global(:root[data-page-in]) .host {
			animation: none;
		}
		.snackbar,
		:global(:root[data-page-in]) .snackbar {
			animation: fade var(--motion-reduced-duration) linear;
		}
		.snackbar.settled,
		:global(:root[data-page-in]) .snackbar.settled {
			animation: none;
		}
	}
</style>
