<script lang="ts">
	import EmptyCard from '#lib/components/EmptyCard.svelte';
	import type { VariantProps } from './variant.js';

	const props: VariantProps = $props();
</script>

<div data-stub={typeof props.onfinish}>
	<EmptyCard title="Variant F is not built yet" />
</div>
