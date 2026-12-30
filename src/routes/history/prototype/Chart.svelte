<script lang="ts">
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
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

	const labels = $derived.by(() => {
		if (lift.measure !== 'weight') return [];
		const placed: { x: number; y: number; half: number; text: string }[] = [];
		for (const index of new Set([at, values.indexOf(high), times.length - 1, 0])) {
			const text = `×${heaviest(times[index]).count}`;
			const half = text.length * 4;
			const x = Math.min(Math.max(points[index].x, LEFT + half), width - half);
			const y = [points[index].y - 10, points[index].y + 19].find(
				(y) =>
					y <= BOTTOM + 14 &&
					placed.every(
						(label) => Math.abs(label.x - x) >= label.half + half || Math.abs(label.y - y) >= 12
					) &&
					points.every((point, one) => {
						const size = one === at ? 9 : 6;
						return (
							Math.abs(point.x - x) >= half + size ||
							point.y + size <= y - 10 ||
							point.y - size >= y + 1
						);
					})
			);
			if (y !== undefined) placed.push({ x, y, half, text });
		}
		return placed;
	});
	const picked = $derived(times[at]);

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

	let earlier: HTMLElement;
	let later: HTMLElement;

	async function step(by: number) {
		choose(at + by);
		await tick();
		if (at === 0) later.querySelector('button')?.focus();
		else if (at === times.length - 1) earlier.querySelector('button')?.focus();
	}

	const SHAPES = ['●', '■', '▲', '◆'];
</script>

<div bind:clientWidth={width}>
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (the Earlier and Later buttons do this by keyboard) -->
	<svg
		{width}
		height={HEIGHT}
		role="img"
		aria-label="Chart over time, from {values[0]} to {values.at(-1)}"
		onclick={pick}
		onpointerdown={press}
		onpointermove={drag}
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
		{#each labels as label (label)}
			<text class="reps" x={label.x} y={label.y}>{label.text}</text>
		{/each}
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
	<div class:off={at === 0} bind:this={earlier}>
		<IconButton label="Earlier time" icon={PREVIOUS_ICON} onclick={() => step(-1)} />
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
	<div class:off={at === times.length - 1} bind:this={later}>
		<IconButton label="Later time" icon={FORWARD_ICON} onclick={() => step(1)} />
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
