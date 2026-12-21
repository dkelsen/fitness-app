<script lang="ts">
	import { closeSheet, isSheetOpen, openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import { closeProblem, currentProblem } from '#lib/problem/problem.svelte.js';
	import BasicDialog from './BasicDialog.svelte';

	const problem = $derived(currentProblem());
	let opened = false;

	$effect(() => {
		if (problem && !opened) void openSheet('problem');
	});

	$effect(() => {
		if (isSheetOpen('problem')) opened = true;
		else if (opened) {
			opened = false;
			closeProblem();
		}
	});
</script>

{#if problem && openSheetName() === 'problem'}
	<BasicDialog headline={problem.headline} text={problem.text}>
		<button class="btn" onclick={() => void closeSheet()}>OK</button>
	</BasicDialog>
{/if}
