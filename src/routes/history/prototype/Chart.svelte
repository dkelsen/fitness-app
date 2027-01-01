<script lang="ts">
	import { dayOf, valueOf, type Lift, type Time } from './data.js';

	let {
		lift,
		times,
		at,
		choose
	}: { lift: Lift; times: Time[]; at: number; choose: (index: number) => void } = $props();

	const HEIGHT = 188;
	const LEFT = 44;
	const RIGHT = 16;
	const TOP = 18;
	const BOTTOM = 160;
	const UNITS = { weight: 'kilograms', reps: 'reps', seconds: 'seconds' };

	let width = $state(364);

	const values = $derived(times.map((time) => valueOf(lift, time)));
	const low = $derived(Math.min(...values));
	const high = $derived(Math.max(...values));

	const points = $derived.by(() => {
		const start = Date.parse(times[0].date);
		const span = Date.parse(times.at(-1)!.date) - start;
		return times.map((time, index) => ({
			x: span
				? LEFT + 12 + ((Date.parse(time.date) - start) / span) * (width - LEFT - 12 - RIGHT)
				: (LEFT + width) / 2,
			y:
				high === low
					? (TOP + BOTTOM) / 2
					: BOTTOM - ((values[index] - low) / (high - low)) * (BOTTOM - TOP)
		}));
	});
	const dot = $derived(times.length > 30 ? 2 : 4.5);
	const picked = $derived(points[at] ?? points[0]);

	function pick(event: MouseEvent) {
		const x = event.clientX - (event.currentTarget as SVGElement).getBoundingClientRect().left;
		let near = 0;
		points.forEach((point, index) => {
			if (Math.abs(point.x - x) < Math.abs(points[near].x - x)) near = index;
		});
		choose(near);
	}

	let pressed: { x: number; y: number } | undefined;
	let sideways = false;

	function press(event: PointerEvent) {
		pressed = { x: event.clientX, y: event.clientY };
		sideways = false;
	}

	function drag(event: PointerEvent) {
		if (!event.buttons || !pressed) return;
		const across = Math.abs(event.clientX - pressed.x);
		sideways ||= across > 12 && across > 2 * Math.abs(event.clientY - pressed.y);
		if (sideways) pick(event);
	}
</script>

<div bind:clientWidth={width}>
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (the arrow buttons do this by keyboard) -->
	<svg
		{width}
		height={HEIGHT}
		role="img"
		aria-label="Chart of the heaviest Set in {UNITS[lift.measure]}, {dayOf(
			times[0].date
		)} to {dayOf(times.at(-1)!.date)}"
		onclick={pick}
		onpointerdown={press}
		onpointermove={drag}
	>
		{#each high === low ? [high] : [low, high] as value (value)}
			{@const y = high === low ? (TOP + BOTTOM) / 2 : value === high ? TOP : BOTTOM}
			<line class="guide" x1={LEFT} x2={width} y1={y} y2={y} />
			<text x="0" y={y + 4}>{value}</text>
		{/each}
		<line class="cursor" x1={picked.x} x2={picked.x} y1={picked.y} y2={HEIGHT} />
		<polyline points={points.map(({ x, y }) => `${x},${y}`).join(' ')} />
		{#each points as { x, y }, index (index)}
			<circle cx={x} cy={y} r={dot} />
		{/each}
		<circle class="chosen" cx={picked.x} cy={picked.y} r="13" />
	</svg>
</div>

<style>
	svg {
		display: block;
		overflow: visible;
		touch-action: pan-y;
		user-select: none;
	}
	text {
		fill: var(--muted);
		font: 12px var(--font-num);
	}
	.guide {
		stroke: var(--line);
	}
	.cursor {
		stroke: var(--muted);
		stroke-dasharray: 3 6;
	}
	polyline {
		fill: none;
		stroke: var(--ink);
		stroke-width: 2;
		stroke-linejoin: round;
	}
	circle {
		fill: var(--ink);
	}
	.chosen {
		fill: var(--accent);
	}
</style>
