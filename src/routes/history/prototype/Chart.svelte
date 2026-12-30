<script lang="ts">
	import { resolve } from '$app/paths';
	import IconButton from '#lib/components/IconButton.svelte';
	import { FORWARD_ICON } from '#lib/components/icons.js';
	import { query } from './address.svelte.js';
	import { longDate, monthName } from './fixtures.js';
	import { chosen } from './memory.svelte.js';
	import { heaviest, valueOf, type Lift, type Time } from './lifts.js';

	let { lift, times }: { lift: Lift; times: Time[] } = $props();

	const PREVIOUS_ICON = { d: 'M15 6l-6 6 6 6' };
	const HEIGHT = 200;
	const LEFT = 40;
	const TOP = 24;
	const BOTTOM = 172;

	let width = $state(364);

	const at = $derived.by(() => {
		const found = times.findIndex((time) => time.session.id === chosen[lift.id]);
		return found < 0 ? times.length - 1 : found;
	});
	const choose = (index: number) => (chosen[lift.id] = times[index].session.id);
	const stamp = (time: Time) => Date.parse(time.session.date);
	const ranges = $derived([...new Set(lift.times.map((time) => time.range).reverse())]);
	const values = $derived(times.map((time) => valueOf(lift, time)));
	const low = $derived(Math.min(...values));
	const high = $derived(Math.max(...values));

	const points = $derived.by(() => {
		const start = stamp(times[0]);
		const span = stamp(times.at(-1)!) - start;
		return times.map((time, index) => ({
			x: span ? LEFT + ((stamp(time) - start) / span) * (width - LEFT - 16) : width / 2,
			y:
				high === low
					? (TOP + BOTTOM) / 2
					: BOTTOM - ((values[index] - low) / (high - low)) * (BOTTOM - TOP),
			shape: ranges.indexOf(time.range)
		}));
	});

	const labelled = $derived([...new Set([0, values.indexOf(high), times.length - 1])]);
	const picked = $derived(times[at]);

	function pick(event: PointerEvent) {
		const x = event.clientX - (event.currentTarget as SVGElement).getBoundingClientRect().left;
		let near = 0;
		points.forEach((point, index) => {
			if (Math.abs(point.x - x) < Math.abs(points[near].x - x)) near = index;
		});
		choose(near);
	}

	const SHAPES = ['●', '■', '▲', '◆'];
</script>

<div bind:clientWidth={width}>
	<svg
		{width}
		height={HEIGHT}
		role="img"
		aria-label="Chart over time, from {values[0]} to {values.at(-1)}"
		onpointerdown={pick}
		onpointermove={(event) => event.buttons && pick(event)}
	>
		{#each high === low ? [high] : [low, high] as value (value)}
			{@const y = high === low ? (TOP + BOTTOM) / 2 : value === high ? TOP : BOTTOM}
			<line class="guide" x1={LEFT} x2={width} y1={y} y2={y} />
			<text x="0" y={y + 4}>{value}</text>
		{/each}
		<line class="cursor" x1={points[at].x} x2={points[at].x} y1="8" y2={BOTTOM + 8} />
		<polyline points={points.map(({ x, y }) => `${x},${y}`).join(' ')} />
		{#each points as { x, y, shape }, index (index)}
			{@const size = index === at ? 7 : 4}
			{#if shape % 4 === 1}
				<rect x={x - size} y={y - size} width={size * 2} height={size * 2} />
			{:else if shape % 4 === 2}
				<path d="M{x} {y - size - 1}l{size + 1} {size * 2}h{-(size + 1) * 2}z" />
			{:else if shape % 4 === 3}
				<path
					d="M{x} {y - size - 1}l{size + 1} {size + 1}l{-size - 1} {size + 1}l{-size - 1} {-size -
						1}z"
				/>
			{:else}
				<circle cx={x} cy={y} r={size} />
			{/if}
		{/each}
		{#if lift.measure === 'weight'}
			{#each labelled as index (index)}
				<text
					class="reps"
					x={Math.min(Math.max(points[index].x, LEFT + 12), width - 14)}
					y={points[index].y - 10}
				>
					×{heaviest(times[index]).count}
				</text>
			{/each}
		{/if}
		<text x={LEFT} y={HEIGHT - 4}>{monthName(times[0].session.date)}</text>
		{#if times.length > 1}
			<text class="end" x={width} y={HEIGHT - 4}>{monthName(times.at(-1)!.session.date)}</text>
		{/if}
	</svg>
</div>

{#if lift.ranged}
	<p class="legend">
		{#each ranges as range, index (range)}
			<span><span aria-hidden="true">{SHAPES[index % 4]}</span> {range}</span>
		{/each}
	</p>
{/if}

<div class="readout">
	<div class:off={at === 0}>
		<IconButton label="Earlier time" icon={PREVIOUS_ICON} onclick={() => choose(at - 1)} />
	</div>
	<a
		class="state-layer"
		aria-live="polite"
		href={resolve(`/history/${lift.id}/${picked.session.id}?${query()}` as '/history')}
	>
		<b>{heaviest(picked).text}</b>
		<span>{longDate(picked.session.date)}</span>
		{#if lift.ranged}<span>{picked.range}</span>{/if}
	</a>
	<div class:off={at === times.length - 1}>
		<IconButton label="Later time" icon={FORWARD_ICON} onclick={() => choose(at + 1)} />
	</div>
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
	.reps {
		fill: var(--ink);
		text-anchor: middle;
	}
	.end {
		text-anchor: end;
	}
	.guide,
	.cursor {
		stroke: var(--line);
	}
	.cursor {
		stroke: var(--muted);
		stroke-dasharray: 3 3;
	}
	polyline {
		fill: none;
		stroke: var(--muted);
		stroke-width: 2;
		stroke-linejoin: round;
	}
	circle,
	rect,
	path {
		fill: var(--ink);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 16px;
		margin: 8px 0 0;
		font-size: 13px;
		color: var(--muted);
	}
	.readout {
		display: flex;
		align-items: center;
		margin: 8px -12px 0;
	}
	a {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		min-height: 56px;
		justify-content: center;
		border-radius: var(--radius);
		text-decoration: none;
		font-size: 13px;
		color: var(--muted);
	}
	b {
		font: 700 18px var(--font-num);
		color: var(--ink);
	}
	.off {
		visibility: hidden;
	}
</style>
