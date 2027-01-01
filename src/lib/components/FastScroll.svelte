<script lang="ts">
	import { LONG_PRESS_MS } from './long-press.js';

	let { list }: { list: HTMLElement | undefined } = $props();

	const LONG_PAGES = 4;
	const HIDE_MS = 1500;
	const THUMB = 48;
	const SLOP = 8;

	let root = $state<HTMLElement | null>(null);
	let track = $state<HTMLElement>();
	let progress = $state(0);
	let long = $state(false);
	let shown = $state(false);
	let dragging = $state(false);
	let letter = $state('');
	let pinnedTop = $state(0);
	let grab = 0;
	let start = { x: 0, y: 0, at: 0 };
	let moved = false;
	let hide: ReturnType<typeof setTimeout> | undefined;

	$effect(() => {
		root = document.getElementById('page-scroll');
		if (!root) return;
		const scroller = root;
		const measure = () => (long = scroller.scrollHeight > scroller.clientHeight * LONG_PAGES);
		const resize = new ResizeObserver(measure);
		resize.observe(scroller);
		if (list) resize.observe(list);
		const scroll = () => {
			const range = scroller.scrollHeight - scroller.clientHeight;
			progress = range > 0 ? scroller.scrollTop / range : 0;
			measure();
			if (!long) return;
			shown = true;
			clearTimeout(hide);
			hide = setTimeout(() => {
				if (!dragging) shown = false;
			}, HIDE_MS);
		};
		scroller.addEventListener('scroll', scroll, { passive: true });
		return () => {
			scroller.removeEventListener('scroll', scroll);
			resize.disconnect();
			clearTimeout(hide);
		};
	});

	$effect(() => {
		if (!root || !long) return;
		const scroller = root;
		scroller.classList.add('no-scrollbar');
		return () => scroller.classList.remove('no-scrollbar');
	});

	function letterAtTop(): string {
		const sections = [...(list?.querySelectorAll<HTMLElement>(':scope > section') ?? [])];
		const headerOverRows = (section: HTMLElement) => {
			const header = section.firstElementChild;
			const row = header?.nextElementSibling;
			return !!row && header.getBoundingClientRect().bottom > row.getBoundingClientRect().top + 0.5;
		};
		const atEnd = !!root && root.scrollTop >= root.scrollHeight - root.clientHeight - 1;
		const current = atEnd ? sections.at(-1) : sections.findLast(headerOverRows);
		return (current ?? sections[0])?.dataset.thumb ?? '';
	}

	function followHeaders() {
		if (!dragging || !list?.isConnected) return;
		letter = letterAtTop();
		requestAnimationFrame(followHeaders);
	}

	function moveTo(clientY: number) {
		if (!track || !root) return;
		const box = track.getBoundingClientRect();
		const room = box.height - THUMB;
		const at = Math.min(Math.max(clientY - box.top - grab, 0), room);
		root.scrollTop = (at / room) * (root.scrollHeight - root.clientHeight);
	}

	function down(event: PointerEvent) {
		if (event.button !== 0) return;
		event.preventDefault();
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		grab = event.clientY - (event.currentTarget as HTMLElement).getBoundingClientRect().top;
		start = { x: event.clientX, y: event.clientY, at: event.timeStamp };
		pinnedTop = track?.getBoundingClientRect().top ?? 0;
		moved = false;
		dragging = true;
		followHeaders();
	}

	function move(event: PointerEvent) {
		if (!dragging) return;
		if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > SLOP) moved = true;
		if (moved) moveTo(event.clientY);
	}

	function tapThrough(event: PointerEvent) {
		const thumb = event.currentTarget as HTMLElement;
		thumb.style.pointerEvents = 'none';
		const below = document.elementFromPoint(start.x, start.y);
		thumb.style.pointerEvents = '';
		shown = false;
		if (below instanceof HTMLElement) below.focus({ focusVisible: false });
		below?.dispatchEvent(
			new MouseEvent('click', {
				bubbles: true,
				cancelable: true,
				clientX: start.x,
				clientY: start.y
			})
		);
	}

	function up(event: PointerEvent) {
		if (!dragging) return;
		dragging = false;
		clearTimeout(hide);
		const tap = !moved && event.timeStamp - start.at < LONG_PRESS_MS;
		if (tap && event.type === 'pointerup') return tapThrough(event);
		hide = setTimeout(() => (shown = false), HIDE_MS);
	}
</script>

{#if root && long}
	<div
		class="fast-scroll"
		class:shown={shown || dragging}
		style:top={dragging ? `${pinnedTop}px` : undefined}
		aria-hidden="true"
		bind:this={track}
	>
		<div
			role="presentation"
			class="thumb"
			class:dragging
			style:top="calc({progress} * (100% - {THUMB}px))"
			onpointerdown={down}
			onpointermove={move}
			onpointerup={up}
			onpointercancel={up}
		>
			<span class="bubble" class:word={letter.length > 1}>{letter}</span>
			<span class="bar"></span>
		</div>
	</div>
{/if}

<style>
	:global(.no-scrollbar) {
		scrollbar-width: none;
	}
	:global(.no-scrollbar::-webkit-scrollbar) {
		display: none;
	}
	.fast-scroll {
		position: fixed;
		z-index: 2;
		top: calc(var(--safe-top) + var(--top-bar-height) + var(--bar-room, 0px));
		right: var(--safe-right);
		bottom: calc(var(--nav-height) + var(--fab-room));
		width: 48px;
		opacity: 0;
		pointer-events: none;
		transition: opacity var(--motion-effects-duration) var(--motion-effects);
	}
	.fast-scroll.shown {
		opacity: 1;
	}
	.thumb {
		position: absolute;
		right: 0;
		width: 48px;
		height: 48px;
		touch-action: none;
		cursor: grab;
	}
	.shown .thumb {
		pointer-events: auto;
	}
	.bar {
		position: absolute;
		top: 4px;
		right: 4px;
		width: 6px;
		height: 40px;
		border-radius: 3px;
		background: var(--muted);
		transition: background-color var(--motion-effects-fast-duration) var(--motion-effects-fast);
	}
	.dragging .bar {
		background: var(--accent);
	}
	.bubble {
		position: absolute;
		top: 0;
		right: 56px;
		display: grid;
		place-items: center;
		min-width: 56px;
		height: 56px;
		box-sizing: border-box;
		white-space: nowrap;
		border-radius: var(--radius);
		background: var(--raised);
		color: var(--accent);
		font: 700 28px var(--font-ui);
		opacity: 0;
		pointer-events: none;
		transition: opacity var(--motion-effects-fast-duration) var(--motion-effects-fast);
	}
	.bubble.word {
		padding-inline: 16px;
		font: 700 20px/1.05 var(--font-ui);
		letter-spacing: -0.02em;
	}
	.dragging .bubble:not(:empty) {
		opacity: 1;
	}
	@media (prefers-reduced-motion: reduce) {
		.fast-scroll {
			transition: opacity var(--motion-reduced-duration) linear;
		}
		.bar {
			transition: none;
		}
		.bubble {
			transition: opacity var(--motion-reduced-duration) linear;
		}
	}
</style>
