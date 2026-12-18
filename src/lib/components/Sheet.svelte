<!--
	A sheet that slides up from the bottom over a dimmed page.
	Open it with openSheet(name) from #lib/navigation/navigation.js and render it while
	openSheetName() === name. It closes on Back, a tap on the dimmed page, a swipe down, and
	the drag handle, and on Esc. Focus moves into it while it is open, and Tab stays inside. A sheet taller than half the screen opens at half height; the handle,
	or a swipe up, then expands it. The handle is a button, so a keyboard can use it too.
-->
<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { closeSheet } from '#lib/navigation/navigation.js';
	import { keepTabInside, takeFocus } from './focus.js';
	import { motionMs } from './motion.js';

	let { label, children }: { label: string; children: Snippet } = $props();

	/** How far (px) a press must move before it is a drag and not a tap. */
	const SLOP = 8;
	/** A swipe faster than this (px/ms) closes or expands, however short. */
	const FLING = 0.5;

	let sheet = $state<HTMLDivElement>();
	let body = $state<HTMLDivElement>();
	/** Whether the content is taller than half the screen, so the sheet can expand. */
	let tall = $state(false);
	let expanded = $state(false);
	/** How far the sheet is dragged down (px); negative when dragged up. */
	let offset = $state(0);
	let dragging = $state(false);
	let closing = $state(false);

	$effect(() => {
		if (!body) return;
		const measure = () => (tall = !!body && body.scrollHeight > innerHeight * 0.5);
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(body);
		return () => observer.disconnect();
	});

	// Focus moves into the sheet when it opens, and back to what had it when it closes
	// (touch-targets-and-accessibility.md rule 9).
	onMount(() => takeFocus(sheet));

	/** Esc closes the sheet; Tab stays inside it. */
	function keydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			void close();
		} else if (sheet) keepTabInside(event, sheet);
	}

	/** Slides the sheet out (with reduced motion, fades it), then closes it as Back would. */
	async function close() {
		if (closing) return;
		closing = true;
		if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
			offset = sheet?.offsetHeight ?? 0;
		}
		await new Promise((resolve) => setTimeout(resolve, motionMs('--motion-exit-duration')));
		await closeSheet();
	}

	/** The handle: expands a half-height sheet, else closes it. */
	function handle() {
		if (tall && !expanded) expanded = true;
		else void close();
	}

	let press: { id: number; y: number; time: number } | undefined;
	/** Set after a drag, so the click that follows it does not press a button. */
	let swallowClick = false;

	function down(event: PointerEvent) {
		if (event.button !== 0 || closing) return;
		// Inside a list that scrolls, the finger scrolls the list (touch-action: pan-y).
		const scroller = (event.target as Element).closest('.content');
		if (scroller && scroller.scrollTop > 0) return;
		press = { id: event.pointerId, y: event.clientY, time: event.timeStamp };
		// On the window, so the drag goes on wherever the pointer goes.
		addEventListener('pointermove', move);
		addEventListener('pointerup', up);
		addEventListener('pointercancel', cancel);
	}

	function stopListening() {
		removeEventListener('pointermove', move);
		removeEventListener('pointerup', up);
		removeEventListener('pointercancel', cancel);
	}

	function move(event: PointerEvent) {
		if (!press || event.pointerId !== press.id) return;
		const dy = event.clientY - press.y;
		if (!dragging) {
			if (Math.abs(dy) < SLOP) return;
			dragging = true;
			// Keeps the drag going when the pointer leaves the window.
			sheet?.setPointerCapture(event.pointerId);
		}
		// Up only as far as the sheet can grow.
		offset = tall && !expanded ? Math.max(dy, -innerHeight * 0.4) : Math.max(dy, 0);
	}

	function up(event: PointerEvent) {
		if (!press || event.pointerId !== press.id) return;
		const speed = (event.clientY - press.y) / Math.max(1, event.timeStamp - press.time);
		press = undefined;
		stopListening();
		if (!dragging) return;
		dragging = false;
		swallowClick = true;
		setTimeout(() => (swallowClick = false));
		const height = sheet?.offsetHeight ?? 1;
		if (offset > height / 3 || speed > FLING) {
			void close();
			return;
		}
		if (tall && !expanded && (offset < -48 || speed < -FLING)) expanded = true;
		offset = 0;
	}

	function cancel() {
		stopListening();
		press = undefined;
		dragging = false;
		offset = 0;
	}

	function click(event: MouseEvent) {
		if (!swallowClick) return;
		event.stopPropagation();
		event.preventDefault();
	}
</script>

<button class="scrim" class:closing aria-label="Close" tabindex="-1" onclick={() => void close()}
></button>
<div
	class="sheet"
	class:expanded
	class:tall
	class:dragging
	class:closing
	role="dialog"
	aria-modal="true"
	aria-label={label}
	tabindex="-1"
	bind:this={sheet}
	style:transform={offset ? `translateY(${offset}px)` : undefined}
	onpointerdown={down}
	onclickcapture={click}
	onkeydown={keydown}
>
	<button
		class="grab"
		aria-label={tall && !expanded ? 'Expand sheet' : 'Close sheet'}
		onclick={handle}
	>
		<span></span>
	</button>
	<div class="content" bind:this={body}>
		{@render children()}
	</div>
</div>

<style>
	.scrim {
		position: fixed;
		inset: 0;
		background: #000a;
		animation: fade var(--motion-effects-duration) var(--motion-effects);
		transition: opacity var(--motion-exit-duration) var(--motion-effects);
		z-index: 10;
	}
	.scrim.closing {
		opacity: 0;
	}
	.sheet {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 11;
		display: flex;
		flex-direction: column;
		max-height: calc(100dvh - 48px - var(--safe-top));
		background: var(--raised);
		border-top: 1px solid var(--line);
		border-radius: 12px 12px 0 0;
		/* Clear of the home indicator (the bottom safe area). */
		padding: 0 var(--page-margin) calc(24px + var(--safe-bottom));
		/* M3: a sheet is part of the screen, so it moves on the standard spatial spring
		   (500ms). It leaves faster, speeding up (motion-and-transitions.md rules 6, 8, 9). */
		animation: up var(--motion-spatial-default) var(--motion-spatial);
		transition:
			transform var(--motion-spatial-default) var(--motion-spatial),
			max-height var(--motion-spatial-default) var(--motion-spatial);
		/* The sheet follows the finger; a tall sheet's content still scrolls (see .content). */
		touch-action: none;
	}
	.sheet.tall:not(.expanded) {
		max-height: 50dvh;
	}
	.sheet.dragging {
		transition: none;
	}
	.sheet.closing {
		transition: transform var(--motion-exit-duration) var(--motion-exit);
	}
	.grab {
		flex: none;
		display: flex;
		align-items: center;
		justify-content: center;
		align-self: center;
		width: 48px;
		height: 48px;
		margin-bottom: -10px;
	}
	.grab span {
		width: 40px;
		height: 4px;
		border-radius: 2px;
		background: var(--muted);
	}
	.content {
		min-height: 0;
		overflow-y: auto;
	}
	/* A tall sheet's content scrolls; drag it by the handle. */
	.tall .content {
		touch-action: pan-y;
	}
	@keyframes up {
		from {
			transform: translateY(100%);
		}
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
	/* Reduced motion: the sheet fades in and does not slide (motion-and-transitions.md rule 7).
	   A drag still moves it with the finger. */
	@media (prefers-reduced-motion: reduce) {
		.scrim {
			animation: fade var(--motion-reduced-duration) linear;
			transition: opacity var(--motion-reduced-duration) linear;
		}
		.sheet {
			animation: fade var(--motion-reduced-duration) linear;
			transition: none;
		}
		.sheet.closing {
			opacity: 0;
			transition: opacity var(--motion-reduced-duration) linear;
		}
	}
</style>
