<script lang="ts">
	import { exit, motionMs } from './motion.js';
	import type { TooltipState } from './tooltip.svelte.js';

	let {
		tip,
		text,
		place = 'above',
		align = 'center'
	}: {
		tip: TooltipState;
		text: string;
		place?: 'above' | 'below';
		align?: 'center' | 'end';
	} = $props();

	const GAP = 4;
	const EDGE = 8;

	function placeBelow(anchor: DOMRect, height: number): boolean {
		const fitsAbove = anchor.top - GAP - height >= EDGE;
		const fitsBelow = anchor.bottom + GAP + height <= innerHeight - EDGE;
		return place === 'below' ? fitsBelow || !fitsAbove : !fitsAbove && fitsBelow;
	}

	function show(node: HTMLElement): boolean {
		node.showPopover();
		const anchor = node.parentElement!.getBoundingClientRect();
		const { width, height } = node.getBoundingClientRect();
		const below = placeBelow(anchor, height);
		const left = align === 'end' ? anchor.right - width : anchor.left + (anchor.width - width) / 2;
		node.style.left = `${Math.min(Math.max(left, EDGE), innerWidth - EDGE - width)}px`;
		node.style.top = `${below ? anchor.bottom + GAP : anchor.top - GAP - height}px`;
		return below;
	}

	function movesAnchor(motion: Animation, anchor: Element): boolean {
		const effect = motion.effect as KeyframeEffect | null;
		return (
			motion.playState === 'running' &&
			!effect?.pseudoElement &&
			Number.isFinite(effect?.getComputedTiming().endTime) &&
			!!effect?.target?.contains(anchor)
		);
	}

	function grow(node: HTMLElement) {
		const anchor = node.parentElement!;
		const moving = document.getAnimations().filter((motion) => movesAnchor(motion, anchor));
		if (!moving.length) return reveal(node);
		void Promise.allSettled(moving.map((motion) => motion.finished)).then(() => {
			if (node.isConnected) reveal(node);
		});
	}

	function reveal(node: HTMLElement) {
		const below = show(node);
		const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const from = below ? 'inset(0px 0px 100% 0px)' : 'inset(100% 0px 0px 0px)';
		node.animate(
			reduced
				? [{ opacity: 0 }, { opacity: 1 }]
				: [{ clipPath: from }, { clipPath: 'inset(0px 0px 0px 0px)' }],
			{
				duration: motionMs('--motion-spatial-fast'),
				easing: reduced ? 'linear' : getComputedStyle(node).getPropertyValue('--motion-spatial')
			}
		);
	}
</script>

{#if tip.open}
	<span class="tooltip" popover="manual" data-tooltip aria-hidden="true" {@attach grow} out:exit>
		{text}
	</span>
{/if}

<style>
	.tooltip {
		position: fixed;
		inset: auto;
		margin: 0;
		border: 0;
		overflow: visible;
		padding: 4px 8px;
		min-height: 24px;
		border-radius: 4px;
		background: var(--ink);
		color: var(--bg);
		font: 12px/16px var(--font-ui);
		white-space: nowrap;
		pointer-events: none;
	}
</style>
