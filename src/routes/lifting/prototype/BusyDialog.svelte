<script lang="ts">
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import { closeSheet } from '#lib/navigation/navigation.js';

	import { screenMoved } from './tap.js';

	let { name, day, resume }: { name: string; day?: string; resume: () => unknown } = $props();
</script>

<BasicDialog
	headline="Finish your Lifting Session first"
	text="{name} is still in progress. Finish it before you {day ? `start ${day}` : 'end the Cycle'}."
>
	<button class="btn" onclick={() => void closeSheet()}>Cancel</button>
	<button
		class="btn"
		onclick={async () => {
			screenMoved();
			await closeSheet();
			await resume();
		}}
	>
		Go to {name}
	</button>
</BasicDialog>
