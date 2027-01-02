<script lang="ts">
	import type { ProgressChart } from '#lib/training/training.js';

	let { name, points }: ProgressChart = $props();

	const HEIGHT = 156;
	const LEFT = 44;
	const RIGHT = 7;
	const TOP = 6.5;
	const BOTTOM = 149.5;
	const MIDDLE = (TOP + BOTTOM) / 2;
	const FIRST_X = LEFT + 12;
	const MANY_POINTS = 30;
	const DRAG_START = 12;

	let width = $state(364);
	let chosen = $state<string>();

	const at = $derived.by(() => {
		const found = points.findIndex((point) => point.day === chosen);
		return found < 0 ? points.length - 1 : found;
	});
	$effect(() => {
		if (chosen !== undefined && !points.some((point) => point.day === chosen)) chosen = undefined;
	});
	const first = $derived(points[0].date);
	const last = $derived(points[points.length - 1].date);

	function choose(index: number) {
		chosen = points[index].day;
	}

	const slides = $derived(points.length > 1);
	const values = $derived(points.map((point) => point.value));
	const low = $derived(Math.min(...values));
	const high = $derived(Math.max(...values));
	const level = $derived(high === low);

	const dots = $derived.by(() => {
		const start = Date.parse(points[0].day);
		const span = Date.parse(points[points.length - 1].day) - start;
		return points.map((point) => ({
			x: span
				? FIRST_X + ((Date.parse(point.day) - start) / span) * (width - FIRST_X - RIGHT)
				: (LEFT + width) / 2,
			y: level ? MIDDLE : BOTTOM - ((point.value - low) / (high - low)) * (BOTTOM - TOP)
		}));
	});
	const radius = $derived(points.length > MANY_POINTS ? 2 : 4.25);
	const labels = $derived(
		level
			? [{ value: high, y: MIDDLE }]
			: [
					{ value: high, y: TOP },
					{ value: low, y: BOTTOM }
				]
	);

	function pick(event: MouseEvent) {
		const x = event.clientX - (event.currentTarget as Element).getBoundingClientRect().left;
		const away = dots.map((dot) => Math.abs(dot.x - x));
		choose(away.indexOf(Math.min(...away)));
	}

	function press(event: KeyboardEvent) {
		const last = points.length - 1;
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

	function hold(event: PointerEvent) {
		pressed = { x: event.clientX, y: event.clientY };
		sideways = false;
	}

	function drag(event: PointerEvent) {
		if (!event.buttons || !pressed) return;
		const across = Math.abs(event.clientX - pressed.x);
		sideways ||= across > DRAG_START && across > Math.abs(event.clientY - pressed.y);
		if (sideways) pick(event);
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex (a slider when it has a tabindex) -->
<div
	bind:clientWidth={width}
	role={slides ? 'slider' : 'img'}
	tabindex={slides ? 0 : undefined}
	aria-label="Chart: {name}, {slides ? `${first} to ${last}` : first}"
	aria-valuemin={slides ? 0 : undefined}
	aria-valuemax={slides ? points.length - 1 : undefined}
	aria-valuenow={slides ? at : undefined}
	aria-valuetext={slides ? `${points[at].text}, ${points[at].date}` : undefined}
	onkeydown={slides ? press : undefined}
>
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (the slider around it does this by keyboard) -->
	<svg {width} height={HEIGHT} onclick={pick} onpointerdown={hold} onpointermove={drag}>
		{#each labels as { value, y } (y)}
			<line class="guide" x1={LEFT} x2={width} y1={y} y2={y} />
			<text x="0" y={y + 4}>{value}</text>
		{/each}
		{#if slides}
			<line class="cursor" x1={dots[at].x} x2={dots[at].x} y1={dots[at].y} y2={HEIGHT} />
		{/if}
		<polyline points={dots.map(({ x, y }) => `${x},${y}`).join(' ')} />
		{#each dots as { x, y }, index (index)}
			<circle cx={x} cy={y} r={radius} />
		{/each}
		{#if slides}
			<circle class="chosen" cx={dots[at].x} cy={dots[at].y} r="6.5" />
		{/if}
	</svg>
</div>
<p>
	<b>{points[at].text}</b>
	<span>{points[at].date}</span>
</p>

<style>
	div {
		margin-top: var(--space-lg);
	}
	div:focus-visible {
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
	p {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-xs);
		margin: var(--space-lg) 0 0;
		font-size: 14px;
		color: var(--muted);
		overflow-wrap: anywhere;
	}
	b {
		font: 700 28px/32px var(--font-num);
		color: var(--ink);
		white-space: nowrap;
	}
</style>
