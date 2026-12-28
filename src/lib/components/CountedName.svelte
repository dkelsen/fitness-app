<script lang="ts">
	let { name, count }: { name: string; count: number } = $props();
</script>

{name} <span>· {count}</span>

<style>
	span {
		color: var(--muted);
	}
</style>
