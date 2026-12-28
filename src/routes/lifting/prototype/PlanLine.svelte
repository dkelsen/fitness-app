<script lang="ts">
	import type { Rx } from './data.js';
	import { rangeText } from './state.svelte.js';

	let { rx, timed }: { rx: Rx; timed: boolean } = $props();
</script>

<p>{rx.sets} × {rangeText(rx, timed)}{rx.note ? ` · ${rx.note}` : ''}</p>

<style>
	p {
		margin: 0;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		font-size: 14px;
		line-height: 20px;
		color: var(--muted);
	}
</style>
