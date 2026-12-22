<script lang="ts">
	import IconButton from '#lib/components/IconButton.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { ACTION_ICONS, EDIT_ICON } from '#lib/exercises/item-action.js';

	let { onedit, ondelete }: { onedit: () => void; ondelete: () => void } = $props();
</script>

<div id="page-scroll">
	<Scaffold title="Stage Squat" back {actions}>
		<p>Primary Muscle: Quads</p>
	</Scaffold>
</div>

{#snippet actions()}
	<IconButton label="Edit" icon={EDIT_ICON} onclick={onedit} />
	<IconButton label="Delete" icon={ACTION_ICONS.delete} onclick={ondelete} />
{/snippet}
