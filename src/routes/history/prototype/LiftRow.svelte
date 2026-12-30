<script lang="ts">
	import { resolve } from '$app/paths';
	import { listKeys } from '#lib/components/list-keys.js';
	import { query } from './address.svelte.js';
	import { longDate, withoutThisYear } from './fixtures.js';
	import { heaviest, trendOf, type Lift } from './lifts.js';
	import Spark from './Spark.svelte';

	let {
		lift,
		trend,
		onopen
	}: { lift: Lift; trend: boolean; onopen?: (event: MouseEvent, lift: Lift) => void } = $props();

	const last = $derived(lift.times[0]);
	const path = $derived(`/history/${lift.id}?${query()}`);
	const range = $derived(lift.ranged ? last.range : undefined);
</script>

<div class="lift-row" {@attach listKeys('.lift-row')}>
	<a
		class="row state-layer"
		href={resolve(path as '/history')}
		onclick={(event) => onopen?.(event, lift)}
	>
		<span class="text">
			<span class="name">{lift.name}</span>
			<span class="support">
				{withoutThisYear(longDate(last.session.date))}{range ? ` · ${range}` : ''}
			</span>
			{#if trend}
				<span class="support">
					{heaviest(last).text} · {trendOf(lift)}
				</span>
			{:else}
				<span class="support sets">
					{#each last.sets as set, at (at)}<span>{set.text}</span>{/each}
				</span>
			{/if}
		</span>
		{#if trend && lift.times.length > 1}<Spark {lift} />{/if}
	</a>
</div>

<style>
	:global(.lift-row + .lift-row) {
		border-top: 1px solid var(--line);
	}
	.row {
		display: flex;
		align-items: center;
		gap: 16px;
		min-height: 72px;
		margin: 0 calc(-1 * var(--page-margin));
		padding: 12px var(--page-margin);
		text-decoration: none;
	}
	.text {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.name {
		font-size: 17px;
		font-weight: 500;
		line-height: 1.35;
	}
	.support {
		font-size: 14px;
		color: var(--muted);
	}
	.sets {
		display: flex;
		flex-wrap: wrap;
		column-gap: 16px;
		font-family: var(--font-num);
		font-size: 13px;
		color: var(--ink);
	}
</style>
