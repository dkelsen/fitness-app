<script lang="ts">
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import { closeSheet } from '#lib/navigation/navigation.js';

	import { screenMoved } from './tap.js';

	let { name, resume }: { name: string; resume: () => unknown } = $props();
</script>

<BasicDialog headline="{name} is in progress">
	<button class="btn" onclick={() => void closeSheet()}>Cancel</button>
	<button
		class="btn"
		onclick={async () => {
			screenMoved();
			await closeSheet();
			await resume();
		}}
	>
		Resume {name}
	</button>
</BasicDialog>
