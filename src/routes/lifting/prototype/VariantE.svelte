<script lang="ts">
	import EmptyCard from '#lib/components/EmptyCard.svelte';
	import type { VariantProps } from './variant.js';

	const props: VariantProps = $props();
</script>

<div data-stub={typeof props.onfinish}>
	<EmptyCard title="Variant E is not built yet" />
</div>
