<script lang="ts">
	import { resolve } from '$app/paths';
	import { listKeys } from '#lib/components/list-keys.js';
	import { agoOf, type Lift } from './data.js';
	import Spark from './Spark.svelte';

	let { lift, onopen }: { lift: Lift; onopen?: (event: MouseEvent, lift: Lift) => void } = $props();
</script>

<div class="lift-row" {@attach listKeys('.lift-row')}>
	<a
		class="row state-layer"
		href={resolve('/history/[slug]', { slug: lift.slug })}
		onclick={(event) => onopen?.(event, lift)}
	>
		<span class="text">
			<span class="name">{lift.name}</span>
			<span class="support">{agoOf(lift.times.at(-1)!.date)}</span>
		</span>
		<Spark {lift} />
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
</style>
