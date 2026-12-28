<script lang="ts">
	import type { Rx } from './data.js';
	import { rangeText } from './state.svelte.js';

	let {
		rx,
		timed,
		sets = true,
		note
	}: { rx: Rx; timed: boolean; sets?: boolean; note?: string } = $props();

	const range = $derived(rangeText(rx, timed));
	const plan = $derived(sets ? `${rx.sets} × ${range}` : timed ? range : `${range} reps`);
</script>

<p>{plan}{note ? ` · ${note}` : ''}</p>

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
