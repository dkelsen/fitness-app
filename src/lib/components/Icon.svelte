<script lang="ts">
	import type { Icon } from '#lib/navigation/destinations.js';

	let { icon, size = 24 }: { icon: Icon; size?: number } = $props();
</script>

<svg
	class:filled={icon.filled}
	viewBox={icon.viewBox ?? '0 0 24 24'}
	width={size}
	height={size}
	aria-hidden="true"
>
	<path d={icon.d} />
</svg>

<style>
	svg {
		flex: none;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	svg.filled {
		fill: currentColor;
		stroke: none;
	}
</style>
