<!--
	A 24px icon from a path (destinations.ts, `Icon`): an outline drawn with a 2px stroke in
	the text colour, or a filled path. Decorative: the control around it carries the name.
-->
<script lang="ts">
	import type { Icon } from '#lib/navigation/destinations.js';

	let { icon }: { icon: Icon } = $props();
</script>

<svg
	class:filled={icon.filled}
	viewBox={icon.viewBox ?? '0 0 24 24'}
	width="24"
	height="24"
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
