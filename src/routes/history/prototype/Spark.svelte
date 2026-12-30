<script lang="ts">
	import { valueOf, type Lift } from './lifts.js';

	let { lift }: { lift: Lift } = $props();

	const points = $derived.by(() => {
		const values = lift.times
			.slice(0, 8)
			.toReversed()
			.map((time) => valueOf(lift, time));
		const low = Math.min(...values);
		const span = Math.max(...values) - low;
		return values.map((value, at) => ({
			x: 4 + (at / (values.length - 1)) * 64,
			y: span ? 28 - ((value - low) / span) * 24 : 16
		}));
	});
</script>

<svg width="72" height="32" aria-hidden="true">
	<polyline points={points.map(({ x, y }) => `${x},${y}`).join(' ')} />
	<circle cx={points.at(-1)!.x} cy={points.at(-1)!.y} r="3" />
</svg>

<style>
	svg {
		flex: none;
	}
	polyline {
		fill: none;
		stroke: var(--muted);
		stroke-width: 2;
		stroke-linejoin: round;
	}
	circle {
		fill: var(--ink);
	}
</style>
