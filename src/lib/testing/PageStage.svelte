<script lang="ts">
	import IconButton from '#lib/components/IconButton.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';

	let { onedit, ondelete }: { onedit: () => void; ondelete: () => void } = $props();
</script>

<div id="page-scroll">
	<Scaffold title="Stage Squat" back {actions}>
		<p>Primary Muscle: Quads</p>
	</Scaffold>
</div>

{#snippet actions()}
	<IconButton label="Edit" icon={{ d: 'M4 20h4L19 9l-4-4L4 16z' }} onclick={onedit} />
	<IconButton label="Delete" icon={{ d: 'M6 7h12M9 7V4h6v3M7 7l1 13h8l1-13' }} onclick={ondelete} />
{/snippet}
