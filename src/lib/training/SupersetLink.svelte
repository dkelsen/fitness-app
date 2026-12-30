<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import { LINK_ICON } from '#lib/components/icons.js';
</script>

<div class="linked"><Icon icon={LINK_ICON} size={18} /></div>

<style>
	.linked {
		display: flex;
		align-items: center;
		gap: 12px;
		margin: 14px 0;
		color: var(--accent);
	}
	.linked::before,
	.linked::after {
		content: '';
		flex: 1;
		height: 1px;
		background: var(--line);
	}
</style>
