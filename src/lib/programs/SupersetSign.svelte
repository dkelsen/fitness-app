<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { LINK_ICON } from '#lib/components/icons.js';

	let { label }: { label: string } = $props();
</script>

<span class="sign" role="img" aria-label={label}><Icon icon={LINK_ICON} size={16} /></span>

<style>
	.sign {
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		margin: 10px;
		border: 1px solid var(--accent);
		border-radius: 50%;
		background: var(--bg);
		color: var(--accent);
	}
</style>
