<script lang="ts">
	let { title }: { title: string } = $props();
</script>

<p class="hero">{title}</p>

<style>
	.hero {
		margin: 8px 0 12px;
		font-size: 56px;
		font-weight: 700;
		line-height: 0.95;
		letter-spacing: -0.03em;
		text-transform: uppercase;
		overflow-wrap: break-word;
	}
</style>
