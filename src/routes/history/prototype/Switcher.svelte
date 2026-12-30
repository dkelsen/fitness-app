<script lang="ts">
	import { goto } from '$app/navigation';
	import { dataNow, historyUrl, variantNow, type Variant } from './address.svelte.js';
	import type { Data } from './fixtures.js';

	const NAMES: Record<Variant, string> = {
		A: 'Timeline',
		B: 'By Cycle',
		C: 'Calendar',
		D: 'Exercise log',
		E: 'Exercise progress'
	};
	const KEYS: Variant[] = ['A', 'B', 'C', 'D', 'E'];
	const DATA: Data[] = ['many', 'one', 'empty'];

	const show = (variant: Variant, data: Data) =>
		void goto(historyUrl(variant, data), { replace: true });

	const turn = (by: number) =>
		show(KEYS[(KEYS.indexOf(variantNow()) + by + KEYS.length) % KEYS.length], dataNow());

	function keydown(event: KeyboardEvent) {
		const target = event.target as HTMLElement;
		if (target.closest('input, textarea, [contenteditable]')) return;
		if (event.key === 'ArrowLeft') turn(-1);
		if (event.key === 'ArrowRight') turn(1);
	}
</script>

<svelte:window onkeydown={keydown} />

<div class="proto">
	<button aria-label="Previous variant" onclick={() => turn(-1)}>←</button>
	<span>{variantNow()} · {NAMES[variantNow()]}</span>
	<button aria-label="Next variant" onclick={() => turn(1)}>→</button>
	<button
		class="data"
		aria-label="Change the data"
		onclick={() => show(variantNow(), DATA[(DATA.indexOf(dataNow()) + 1) % 3])}
	>
		{dataNow()}
	</button>
</div>

<style>
	.proto {
		position: fixed;
		bottom: calc(var(--nav-height) + 8px);
		left: 50%;
		z-index: 4;
		display: flex;
		align-items: center;
		transform: translateX(-50%);
		border-radius: 24px;
		background: #ff4fd8;
		color: #000;
		font: 12px var(--font-num);
		white-space: nowrap;
	}
	button {
		min-width: 48px;
		height: 48px;
		color: #000;
	}
	span {
		min-width: 144px;
		text-align: center;
	}
	.data {
		padding: 0 12px;
		border-left: 1px solid #000;
	}
</style>
