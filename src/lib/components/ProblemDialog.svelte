<script lang="ts">
	import {
		closeEmptySheets,
		closeSheet,
		isSheetOpen,
		openSheet,
		openSheetName
	} from '#lib/navigation/navigation.js';
	import { closeProblem, currentProblem } from '#lib/problem/problem.svelte.js';
	import { goToSession } from '#lib/training/go-to-session.js';
	import type { InProgress } from '#lib/problem/finish-first.js';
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

	$effect(() => closeEmptySheets({ problem: !!problem }));

	let going = false;

	async function go(session: InProgress) {
		if (going) return;
		going = true;
		try {
			await goToSession(session);
		} finally {
			going = false;
		}
	}
</script>

{#if problem && openSheetName() === 'problem'}
	<BasicDialog headline={problem.headline} text={problem.text}>
		{#if problem.inProgress}
			{@const session = problem.inProgress}
			<button class="btn" onclick={() => void closeSheet()}>Cancel</button>
			<button class="btn" onclick={() => void go(session)}>Go to {session.name}</button>
		{:else}
			<button class="btn" onclick={() => void closeSheet()}>OK</button>
		{/if}
	</BasicDialog>
{/if}
