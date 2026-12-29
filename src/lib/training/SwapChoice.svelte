<script lang="ts" module>
	export type SwapFor = 'today' | 'workout-day';
</script>

<script lang="ts">
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import Radio from '#lib/components/Radio.svelte';
	import { closeSheet } from '#lib/navigation/navigation.js';

	let {
		exercise,
		canUpdate,
		onswap
	}: {
		exercise: string;
		canUpdate: boolean;
		onswap: (choice: SwapFor) => void;
	} = $props();

	const options = $derived<{ value: SwapFor; label: string }[]>([
		{ value: 'today', label: 'This Lifting Session only' },
		...(canUpdate ? [{ value: 'workout-day' as const, label: 'Update the Workout Day' }] : [])
	]);
	let marked = $state<SwapFor>('today');
	const choice = $derived(canUpdate ? marked : 'today');
</script>

<BasicDialog headline="Swap to {exercise}?">
	{#snippet field()}
		<div role="radiogroup" aria-label="How long the Swap lasts">
			{#each options as { value, label } (value)}
				<div class="option">
					<label class="state-layer">
						<span>{label}</span>
						<Radio
							name="swap-for"
							{value}
							checked={choice === value}
							onchange={() => (marked = value)}
						/>
					</label>
				</div>
			{/each}
		</div>
	{/snippet}
	<button class="btn" onclick={() => void closeSheet()}>Cancel</button>
	<button class="btn" onclick={() => onswap(choice)}>Swap</button>
</BasicDialog>

<style>
	label {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		min-height: 56px;
		margin: 0 -24px;
		padding: 8px 24px;
		overflow-wrap: anywhere;
		cursor: pointer;
	}
	.option + .option {
		border-top: 1px solid var(--line);
	}
	label:has(:global(input:focus-visible)) {
		outline: 2px solid var(--accent);
		outline-offset: -2px;
	}
</style>
