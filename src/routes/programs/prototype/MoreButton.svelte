<!--
	PROTOTYPE (issue #12): the ⋮ button that opens an item's menu. 48 × 48px. Its click does
	not reach the row under it.
-->
<script lang="ts">
	let { label, onclick }: { label: string; onclick: () => void } = $props();
</script>

<button
	class="more"
	aria-label={label}
	onclick={(e) => {
		e.stopPropagation();
		e.preventDefault();
		onclick();
	}}
	onkeydown={(e) => e.stopPropagation()}
>
	<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
		<circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" />
	</svg>
</button>

<style>
	.more {
		flex: none;
		width: 48px;
		height: 48px;
		display: grid;
		place-items: center;
		color: var(--muted);
		border-radius: var(--radius);
	}
	.more:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: -2px;
	}
</style>
