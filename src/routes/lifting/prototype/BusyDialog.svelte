<script lang="ts">
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import { closeSheet } from '#lib/navigation/navigation.js';

	import { screenMoved } from './tap.js';

	let { name, day, resume }: { name: string; day?: string; resume: () => unknown } = $props();
</script>

<BasicDialog
	headline="Finish {name} first"
	text="You can start {day ?? 'a new Cycle'} after you finish this Lifting Session."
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
