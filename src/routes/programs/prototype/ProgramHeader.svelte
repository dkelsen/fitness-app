<!--
	PROTOTYPE (issue #12): the Program's name, its ⋮ menu (Rename, Duplicate, Archive,
	Delete: the same as on the Programs list) and the running-Cycle note.
-->
<script lang="ts">
	import MoreButton from './MoreButton.svelte';
	import { locked, type Program } from './data.svelte.js';

	let { prog, onmenu }: { prog: Program; onmenu: () => void } = $props();
	const isLocked = $derived(locked(prog));
</script>

<div class="top">
	<div class="names">
		<div class="label">
			Program{#if prog.archived}&nbsp;· Archived{/if}{#if isLocked}&nbsp;·
				<span class="run">Cycle running</span>{/if}
		</div>
		<h1 class="title name">{prog.name}</h1>
	</div>
	<MoreButton label="More actions for {prog.name}" onclick={onmenu} />
</div>

{#if isLocked}
	<p class="lock">
		Its shape is locked while the Cycle runs. You can still edit inside each Workout Day.
	</p>
{/if}

<style>
	.top {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		margin-right: -12px;
	}
	.names {
		flex: 1;
		min-width: 0;
	}
	.run {
		color: var(--accent);
	}
	.name {
		margin: 4px 0 12px;
		overflow-wrap: anywhere;
	}
	.lock {
		color: var(--muted);
		font-size: 14px;
		margin: 0 0 12px;
	}
</style>
