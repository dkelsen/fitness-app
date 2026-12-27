<script lang="ts">
	import FullScreenDialog from '#lib/components/FullScreenDialog.svelte';
	import NumberField from '#lib/components/NumberField.svelte';
	import { closeSheet } from '#lib/navigation/navigation.js';
	import { screenMoved } from './tap.js';
	import { app, startCycle } from './state.svelte.js';

	let { picked }: { picked?: string } = $props();

	// svelte-ignore state_referenced_locally
	let programId = $state(picked);
	let weeks = $state<number | undefined>(10);
	let asked = $state(false);
	let saved = false;

	const dirty = () => !saved && (programId !== picked || weeks !== 10);

	async function save() {
		asked = true;
		if (!programId || !weeks || weeks > 52) return;
		saved = true;
		screenMoved();
		startCycle(programId, weeks);
		await closeSheet();
	}
</script>

<FullScreenDialog
	name="lifting:start-cycle"
	title="Start a Cycle"
	save="Start"
	{dirty}
	keep={() => {}}
	onsave={() => void save()}
>
	<fieldset>
		<legend class="label">Program</legend>
		{#each app.programs as program (program.id)}
			<label class="state-layer">
				<span>
					{program.name}<small>{program.perWeek} Workout Days per Cycle Week</small>
				</span>
				<input
					type="radio"
					name="program"
					value={program.id}
					checked={programId === program.id}
					onchange={() => (programId = program.id)}
				/>
			</label>
		{/each}
		{#if asked && !programId}<p role="alert">Pick a Program</p>{/if}
	</fieldset>
	<NumberField
		label="Cycle Weeks"
		value={weeks}
		set={(value: number | undefined) => (weeks = value)}
		max={52}
		error={asked && !weeks
			? 'Enter the number of Cycle Weeks'
			: asked && weeks! > 52
				? 'Use 52 Cycle Weeks or fewer'
				: undefined}
	/>
</FullScreenDialog>

<style>
	fieldset {
		margin: 0 0 28px;
		padding: 0;
		border: 0;
	}
	label {
		display: flex;
		align-items: center;
		gap: 16px;
		min-height: 64px;
	}
	label > span {
		flex: 1;
	}
	input {
		appearance: none;
		flex: none;
		display: grid;
		place-items: center;
		width: 20px;
		height: 20px;
		margin: 0 2px;
		border: 2px solid var(--muted);
		border-radius: 50%;
	}
	input:checked {
		border-color: var(--accent);
	}
	input:checked::after {
		content: '';
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: var(--accent);
	}
	small {
		display: block;
		color: var(--muted);
		font-size: 14px;
	}
	p {
		margin: 0;
		color: var(--danger);
		font-size: 14px;
	}
</style>
