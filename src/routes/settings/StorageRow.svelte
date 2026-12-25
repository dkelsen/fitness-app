<script lang="ts">
	import Row from '#lib/components/settings/Row.svelte';

	let { kept }: { kept: boolean | undefined } = $props();
</script>

{#if kept === false}
	<Row label="This Device may clear your data" />
{/if}
