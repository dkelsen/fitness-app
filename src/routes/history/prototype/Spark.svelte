<script lang="ts">
	import { comparisonOf, lineOf, valueOf, type Lift } from './data.js';

	let { lift }: { lift: Lift } = $props();

	const WORDS = { up: 'Trend: up', down: 'Trend: down', flat: 'Trend: no clear change' };

	const direction = $derived(comparisonOf(lift).direction);
	const points = $derived.by(() => {
		const times = lineOf(lift);
		if (!times.length) return [];
		const values = times.map((time) => valueOf(lift, time));
		const low = Math.min(...values);
		const span = Math.max(...values) - low;
		const first = Date.parse(times[0].date);
		const length = Date.parse(times.at(-1)!.date) - first;
		return values.map((value, at) => ({
			x: length ? 4 + ((Date.parse(times[at].date) - first) / length) * 64 : 68,
			y: span ? 28 - ((value - low) / span) * 24 : 16
		}));
	});
</script>

<svg class={direction} width="72" height="32" role="img" aria-label={WORDS[direction]}>
	{#if points.length}
		<polyline points={points.map(({ x, y }) => `${x},${y}`).join(' ')} />
		<circle cx={points.at(-1)!.x} cy={points.at(-1)!.y} r="3.5" />
	{/if}
</svg>

<style>
	svg {
		flex: none;
		color: var(--muted);
	}
	.up {
		color: var(--accent);
	}
	.down {
		color: var(--danger);
	}
	polyline {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linejoin: round;
	}
	circle {
		fill: currentColor;
	}
</style>
