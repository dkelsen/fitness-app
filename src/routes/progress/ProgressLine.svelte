<script lang="ts">
	import type { ProgressLine } from '#lib/training/training.js';

	let { line }: { line: ProgressLine } = $props();

	const WORDS = { up: 'Trend: up', down: 'Trend: down', flat: 'Trend: no clear change' };

	const points = $derived.by(() => {
		const times = line.points.map(({ day }) => Date.parse(day));
		const values = line.points.map(({ value }) => value);
		const length = times[times.length - 1] - times[0];
		const low = Math.min(...values);
		const span = Math.max(...values) - low;
		return values.map((value, at) => ({
			x: length ? 4 + ((times[at] - times[0]) / length) * 64 : 68,
			y: span ? 28 - ((value - low) / span) * 24 : 16
		}));
	});
	const last = $derived(points[points.length - 1]);
</script>

<svg class={line.trend} width="72" height="32" role="img" aria-label={WORDS[line.trend]}>
	<polyline points={points.map(({ x, y }) => `${x},${y}`).join(' ')} />
	<circle cx={last.x} cy={last.y} r="3.5" />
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
