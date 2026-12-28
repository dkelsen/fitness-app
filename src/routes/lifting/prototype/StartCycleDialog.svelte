<script lang="ts" module>
	const behindDiscard: { typed?: { programId?: string; weeks?: number } } = {};
</script>

<script lang="ts">
	import FullScreenDialog from '#lib/components/FullScreenDialog.svelte';
	import NumberField from '#lib/components/NumberField.svelte';
	import { closeSheet } from '#lib/navigation/navigation.js';
	import Radio from './Radio.svelte';
	import { screenMoved } from './tap.js';
	import { startablePrograms, startCycle } from './state.svelte.js';

	let { picked }: { picked?: string } = $props();

	const { typed } = behindDiscard;
	behindDiscard.typed = undefined;
	// svelte-ignore state_referenced_locally
	let programId = $state(typed ? typed.programId : picked);
	let weeks = $state<number | undefined>(typed ? typed.weeks : 10);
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
	keep={() => (behindDiscard.typed = { programId, weeks })}
	onsave={() => void save()}
>
	<fieldset>
		<legend class="label">Program</legend>
		{#each startablePrograms() as program (program.id)}
			<label class="state-layer">
				<span>
					{program.name}<small>{program.perWeek} Workout Days per Cycle Week</small>
				</span>
				<Radio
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
