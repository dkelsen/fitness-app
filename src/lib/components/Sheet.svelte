<!--
	A sheet that slides up from the bottom over a dimmed page.
	Open it with openSheet(name) from #lib/navigation/navigation.js and render it while
	openSheetName() === name. Back, or a tap on the dimmed page, closes it.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { closeSheet } from '#lib/navigation/navigation.js';

	let { label, children }: { label: string; children: Snippet } = $props();
</script>

<button class="scrim" aria-label="Close" tabindex="-1" onclick={() => closeSheet()}></button>
<div class="sheet" role="dialog" aria-modal="true" aria-label={label}>
	<div class="grab"></div>
	{@render children()}
</div>

<style>
	.scrim {
		position: fixed;
		inset: 0;
		background: #000a;
		animation: fade 0.15s;
		z-index: 10;
	}
	.sheet {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 11;
		background: var(--raised);
		border-top: 1px solid var(--line);
		border-radius: 12px 12px 0 0;
		padding: 10px 20px 24px;
		animation: up 0.18s ease-out;
	}
	.grab {
		width: 40px;
		height: 4px;
		border-radius: 2px;
		background: var(--dim);
		margin: 0 auto 16px;
	}
	@keyframes up {
		from {
			transform: translateY(100%);
		}
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
</style>
