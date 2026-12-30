<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { closeSheet } from '#lib/navigation/navigation.js';
	import { inertBehind, keepTabInside, takeFocus } from './focus.js';
	import { exit, guardSecondTap, motionMs } from './motion.js';

	let {
		label,
		wholeAtOnce = false,
		children
	}: { label: string; wholeAtOnce?: boolean; children: Snippet } = $props();

	const SLOP = 8;
	const FLING = 0.5;
	const FULL = 'calc(100dvh - 48px - var(--safe-top))';

	let sheet = $state<HTMLDivElement>();
	let scrim = $state<HTMLButtonElement>();
	let body = $state<HTMLDivElement>();
	let tall = $state(false);
	// svelte-ignore state_referenced_locally
	let expanded = $state(wholeAtOnce);
	let offset = $state(0);
	let grow = $state(0);
	let dragging = $state(false);
	let closing = $state(false);
	let opened = $state(false);
	let atTop = $state(true);

	$effect(() => {
		if (!body) return;
		const measure = () => (tall = !!body && body.scrollHeight > innerHeight * 0.5);
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(body);
		return () => observer.disconnect();
	});

	onMount(() => {
		const giveBack = takeFocus(sheet);
		const free = sheet ? inertBehind(sheet, scrim) : () => {};
		const unguard = guardSecondTap();
		return () => {
			unguard();
			free();
			giveBack();
		};
	});

	function keydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			void close();
		} else if (sheet) keepTabInside(event, sheet);
	}

	async function close() {
		if (closing) return;
		closing = true;
		if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
			offset = sheet?.offsetHeight ?? 0;
		}
		await new Promise((resolve) => setTimeout(resolve, motionMs('--motion-exit-duration')));
		await closeSheet();
	}

	function handle() {
		if (tall && !expanded) expanded = true;
		else void close();
	}

	let press: { id: number; y: number; time: number } | undefined;
	let swallowClick = false;

	function down(event: PointerEvent) {
		if (event.button !== 0 || closing) return;
		const scroller = expanded && (event.target as Element).closest('.content');
		if (scroller && scroller.scrollTop > 0) return;
		press = { id: event.pointerId, y: event.clientY, time: event.timeStamp };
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
			sheet?.setPointerCapture(event.pointerId);
		}
		const half = tall && !expanded;
		grow = half ? Math.min(Math.max(-dy, 0), innerHeight * 0.5) : 0;
		offset = Math.max(dy, 0);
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
		if (tall && !expanded && (grow > 48 || speed < -FLING)) expanded = true;
		grow = 0;
		offset = 0;
	}

	function cancel() {
		stopListening();
		press = undefined;
		dragging = false;
		grow = 0;
		offset = 0;
	}

	function click(event: MouseEvent) {
		if (!swallowClick) return;
		event.stopPropagation();
		event.preventDefault();
	}

	const leave = (node: HTMLElement, slide: boolean) =>
		exit(node, {
			skip: () => closing,
			style: slide ? (shown) => `transform: translateY(${(1 - shown) * 100}%)` : undefined
		});
</script>

<button
	class="scrim"
	bind:this={scrim}
	class:closing
	aria-label="Close"
	tabindex="-1"
	onclick={() => void close()}
	out:leave={false}
></button>
<div
	class="sheet"
	class:expanded
	class:tall
	class:dragging
	class:closing
	class:opened
	role="dialog"
	aria-modal="true"
	aria-label={label}
	tabindex="-1"
	bind:this={sheet}
	style:transform={offset ? `translateY(${offset}px)` : undefined}
	style:max-height={grow ? `min(calc(50dvh + ${grow}px), ${FULL})` : undefined}
	onpointerdown={down}
	onclickcapture={click}
	onanimationend={(event) => (opened ||= event.target === sheet)}
	onkeydown={keydown}
	out:leave={true}
>
	<button
		class="grab"
		aria-label={tall && !expanded ? 'Expand sheet' : 'Close sheet'}
		onclick={handle}
	>
		<span></span>
	</button>
	<div
		class="content"
		class:at-top={atTop}
		bind:this={body}
		onscroll={() => (atTop = !body?.scrollTop)}
	>
		{@render children()}
	</div>
</div>

<style>
	.scrim {
		position: fixed;
		inset: 0;
		background: var(--scrim);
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
		padding: 0 var(--page-margin) calc(24px + var(--safe-bottom));
		animation: up var(--motion-spatial-default) var(--motion-spatial);
		transition: transform var(--motion-spatial-default) var(--motion-spatial);
		touch-action: none;
	}
	.sheet.opened {
		transition:
			transform var(--motion-spatial-default) var(--motion-spatial),
			max-height var(--motion-spatial-default) var(--motion-spatial);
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
		position: relative;
		z-index: 2;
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
		clip-path: inset(1px 0 0 0);
		touch-action: none;
	}
	.expanded .content {
		touch-action: pan-y;
	}
	.expanded .content.at-top {
		touch-action: pan-down;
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
	@media (prefers-reduced-motion: reduce) {
		.scrim {
			animation: fade var(--motion-reduced-duration) linear;
			transition: opacity var(--motion-reduced-duration) linear;
		}
		.sheet,
		.sheet.opened {
			animation: fade var(--motion-reduced-duration) linear;
			transition: none;
		}
		.sheet.closing {
			opacity: 0;
			transition: opacity var(--motion-reduced-duration) linear;
		}
	}
</style>
