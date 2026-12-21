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

	function grow(node: HTMLElement) {
		const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const from = place === 'below' ? 'inset(0px 0px 100% 0px)' : 'inset(100% 0px 0px 0px)';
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
	<span class="tooltip {place} {align}" data-tooltip aria-hidden="true" {@attach grow} out:exit>
		{text}
	</span>
{/if}

<style>
	.tooltip {
		position: absolute;
		z-index: 5;
		padding: 4px 8px;
		min-height: 24px;
		border-radius: 4px;
		background: var(--ink);
		color: var(--bg);
		font: 12px/16px var(--font-ui);
		white-space: nowrap;
		pointer-events: none;
	}
	.above {
		bottom: calc(100% + 4px);
	}
	.below {
		top: calc(100% + 4px);
	}
	.center {
		left: 50%;
		transform: translateX(-50%);
	}
	.end {
		right: 0;
	}
</style>
