<script lang="ts">
	import Icon from './Icon.svelte';
	import { CHECK_ICON } from './icons.js';
	import { curveOf, motionMs } from './motion.js';

	let { label, on, onclick }: { label: string; on: boolean; onclick: () => void } = $props();

	function reveal(mark: HTMLElement) {
		const width = mark.offsetWidth;
		const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		return {
			duration: motionMs('--motion-spatial-fast'),
			easing: reduced ? (t: number) => t : curveOf('--motion-spatial'),
			css: (t: number) =>
				reduced
					? `opacity: ${t}`
					: `width: ${t * width}px; margin-left: ${t * -8}px; opacity: ${t}; transform: scale(${t})`
		};
	}
</script>

<button type="button" class="chip" class:on aria-pressed={on} {onclick}>
	<span class="pill">
		{#if on}
			<span class="mark" transition:reveal><Icon icon={CHECK_ICON} size={18} /></span>
		{/if}
		{label}
	</span>
</button>

<style>
	.chip {
		flex: none;
		display: grid;
		align-items: center;
		height: 48px;
	}
	.pill {
		position: relative;
		display: flex;
		align-items: center;
		height: 32px;
		padding: 0 16px;
		overflow: hidden;
		border: 1px solid var(--line);
		border-radius: 8px;
		font-size: 14px;
		font-weight: 500;
		color: var(--muted);
		white-space: nowrap;
		transition:
			background-color var(--motion-effects-duration) var(--motion-effects),
			border-color var(--motion-effects-duration) var(--motion-effects),
			color var(--motion-effects-duration) var(--motion-effects);
	}
	.pill::before {
		content: '';
		position: absolute;
		inset: 0;
		background: var(--state-pressed);
		opacity: 0;
		pointer-events: none;
		transition: opacity var(--motion-effects-duration) var(--motion-effects);
	}
	.chip:active .pill::before {
		opacity: 1;
		transition-duration: var(--motion-effects-fast-duration);
	}
	.mark {
		flex: none;
		display: grid;
		align-items: center;
		justify-items: start;
		width: 26px;
		margin-left: -8px;
		overflow: hidden;
	}
	.on .pill {
		border-color: var(--surface);
		background: var(--surface);
		color: var(--ink);
	}
	.chip:focus-visible {
		outline: none;
	}
	.chip:focus-visible .pill {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}
	@media (prefers-reduced-motion: reduce) {
		.pill,
		.pill::before {
			transition: none;
		}
	}
</style>
