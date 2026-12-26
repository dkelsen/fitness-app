<script lang="ts">
	import EmptyCard from '#lib/components/EmptyCard.svelte';
	import type { VariantProps } from './variant.js';

	let props: VariantProps = $props();
</script>

<EmptyCard
	title="Variant B (Focus) is not built yet"
	text={`${Object.keys(props).length} props ready`}
/>
