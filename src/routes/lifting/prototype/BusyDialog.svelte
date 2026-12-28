<script lang="ts" module>
	// PROTOTYPE: ?busy=3a to 3d shows the wording for "End Cycle" during a Lifting Session.
	const [loaded] = performance.getEntriesByType('navigation');
	const variant = new URL(loaded.name).searchParams.get('busy') ?? '';
	const LONG = 'Finish your Lifting Session first';
</script>

<script lang="ts">
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import { closeSheet } from '#lib/navigation/navigation.js';

	import { screenMoved } from './tap.js';

	let { name, day, resume }: { name: string; day?: string; resume: () => unknown } = $props();
</script>

<BasicDialog
	headline={['3b', '3c', '3d'].includes(variant) ? LONG : `Finish ${name} first`}
	text={variant === '3a' || variant === '3b'
		? undefined
		: variant === '3c'
			? `${name} is still in progress.`
			: variant === '3d'
				? `${name} is still in progress. Finish it before you end the Cycle.`
				: `You can start ${day ?? 'a new Cycle'} after you finish this Lifting Session.`}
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
