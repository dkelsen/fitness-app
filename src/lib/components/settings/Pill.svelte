<!-- A small status pill: lime when `on`, grey otherwise ("ON" / "LOCAL"). -->
<script lang="ts">
	let { text, on = false }: { text: string; on?: boolean } = $props();
</script>

<span class="pill" class:on>{text}</span>

<style>
	.pill {
		font: 600 11px var(--font-num);
		letter-spacing: 0.06em;
		padding: 3px 8px;
		border-radius: 999px;
		color: var(--muted);
		background: var(--surface);
	}
	.on {
		color: var(--accent);
		background: color-mix(in srgb, var(--accent) 14%, var(--bg));
	}
</style>
