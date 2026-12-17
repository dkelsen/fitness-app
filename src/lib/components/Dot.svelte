<!--
	The red dot: changes are waiting and can't sync until the Owner acts. It shows on Settings
	in the navigation bar, and on the Settings line that says why (status.ts, showsDot).
	Inside a control that already says it in its label, pass `decorative`.
-->
<script lang="ts">
	let { decorative = false }: { decorative?: boolean } = $props();
</script>

{#if decorative}
	<span class="dot" aria-hidden="true"></span>
{:else}
	<span class="dot" role="img" aria-label="Changes can't sync"></span>
{/if}

<style>
	.dot {
		display: inline-block;
		flex: none;
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--danger);
	}
</style>
