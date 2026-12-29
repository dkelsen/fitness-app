<script lang="ts">
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import { deviceTraining } from '#lib/device-store.js';
	import {
		closeSheet,
		closeSheetIfOnTop,
		isSheetOpen,
		openSheet
	} from '#lib/navigation/navigation.js';
	import { showProblem } from '#lib/problem/problem.svelte.js';
	import type { RunningCycle } from './training.js';

	const SETS_STAY = 'Your logged Sets stay in History.';

	let asked = $state<{ text: string; confirm: string; run: () => Promise<void> }>();
	let busy = false;

	export function askToEnd({ id }: RunningCycle) {
		asked = { text: SETS_STAY, confirm: 'End Cycle', run: () => end(id) };
		void openSheet('cycle-end');
	}

	export function askToReplace({ program }: RunningCycle, startAnother: () => void) {
		asked = {
			text: `${program} ends when you start the new Cycle. ${SETS_STAY}`,
			confirm: 'Continue',
			run: async () => {
				await closeSheet();
				startAnother();
			}
		};
		void openSheet('cycle-end');
	}

	async function end(cycleId: string) {
		const result = await (await deviceTraining()).end(cycleId);
		if (result.ok) await closeSheetIfOnTop('cycle-end');
		else showProblem({ headline: "Couldn't end the Cycle", text: result.problem });
	}

	async function confirm() {
		if (busy) return;
		busy = true;
		await asked?.run();
		busy = false;
	}
</script>

{#if asked && isSheetOpen('cycle-end')}
	<BasicDialog headline="End your current Cycle?" text={asked.text}>
		<button class="btn" onclick={() => void closeSheet()}>Cancel</button>
		<button class="btn danger" onclick={() => void confirm()}>{asked.confirm}</button>
	</BasicDialog>
{/if}
