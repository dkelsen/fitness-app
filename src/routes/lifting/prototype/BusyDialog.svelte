<script lang="ts">
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import { closeSheet } from '#lib/navigation/navigation.js';

	import { screenMoved } from './tap.js';

	// day is the Cycle Day that was to start. ending is for an End Cycle action.
	let {
		name,
		day,
		ending = false,
		resume
	}: { name: string; day?: string; ending?: boolean; resume: () => unknown } = $props();
</script>

<BasicDialog
	headline="Finish your Lifting Session first"
	text="{name} is still in progress. Finish it before you {ending
		? 'end the Cycle'
		: `start ${day ?? 'a new Cycle'}`}."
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
