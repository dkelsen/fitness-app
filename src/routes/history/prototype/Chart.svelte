<script lang="ts">
	import { dayOf, heaviest, textOf, valueOf, type Lift, type Time } from './data.js';

	let {
		lift,
		times,
		at,
		label,
		choose
	}: {
		lift: Lift;
		times: Time[];
		at: number;
		label: string;
		choose: (index: number) => void;
	} = $props();

	const HEIGHT = 156;
	const LEFT = 44;
	const RIGHT = 7;
	const TOP = 6.5;
	const BOTTOM = 149.5;

	let width = $state(364);

	const slides = $derived(times.length > 1);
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
	const dot = $derived(times.length > 30 ? 2 : 4.25);
	const picked = $derived(points[at] ?? points[0]);

	function pick(event: MouseEvent) {
		const x = event.clientX - (event.currentTarget as SVGElement).getBoundingClientRect().left;
		let near = 0;
		points.forEach((point, index) => {
			if (Math.abs(point.x - x) < Math.abs(points[near].x - x)) near = index;
		});
		choose(near);
	}

	function keys(event: KeyboardEvent) {
		const last = times.length - 1;
		const to: Record<string, number> = {
			ArrowLeft: at - 1,
			ArrowDown: at - 1,
			ArrowRight: at + 1,
			ArrowUp: at + 1,
			Home: 0,
			End: last
		};
		if (!(event.key in to) || event.altKey || event.ctrlKey || event.metaKey) return;
		event.preventDefault();
		choose(Math.min(last, Math.max(0, to[event.key])));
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
		sideways ||= across > 12 && across > Math.abs(event.clientY - pressed.y);
		if (sideways) pick(event);
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex (a slider when it has a tabindex) -->
<div
	class="chart"
	bind:clientWidth={width}
	role={slides ? 'slider' : 'img'}
	tabindex={slides ? 0 : undefined}
	aria-label="Chart: {label}, {dayOf(times[0].date)} to {dayOf(times.at(-1)!.date)}"
	aria-valuemin={slides ? 0 : undefined}
	aria-valuemax={slides ? times.length - 1 : undefined}
	aria-valuenow={slides ? at : undefined}
	aria-valuetext={slides
		? `${textOf(lift, heaviest(times[at].sets))}, ${dayOf(times[at].date)}`
		: undefined}
	onkeydown={slides ? keys : undefined}
>
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (the slider around it does this by keyboard) -->
	<svg {width} height={HEIGHT} onclick={pick} onpointerdown={press} onpointermove={drag}>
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
		<circle class="chosen" cx={picked.x} cy={picked.y} r="6.5" />
	</svg>
</div>

<style>
	.chart {
		margin-top: 22px;
	}
	.chart:focus-visible {
		outline-offset: 4px;
	}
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
