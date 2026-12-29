<script lang="ts">
	import { enterMovesOn } from '#lib/components/enter-next.js';
	import { focusWhenOpen } from '#lib/components/focus.js';
	import Sheet from '#lib/components/Sheet.svelte';
	import WideButton from '#lib/components/settings/WideButton.svelte';
	import { closeSheet } from '#lib/navigation/navigation.js';
	import type { CommandResult } from '#lib/programs/programs.js';
	import type { LoggingExercise, SetBox, SetDraft } from './training.js';

	let {
		exercise,
		box,
		onlog
	}: {
		exercise: LoggingExercise;
		box: SetBox;
		onlog: (set: SetDraft) => Promise<CommandResult>;
	} = $props();

	// svelte-ignore state_referenced_locally
	let weight = $state(box.logged?.weight ?? '');
	// svelte-ignore state_referenced_locally
	let count = $state(box.logged?.count ?? '');
	let problem = $state<string>();
	let saving = false;

	async function log(event: SubmitEvent) {
		event.preventDefault();
		if (saving) return;
		saving = true;
		problem = undefined;
		const logged = await onlog({ prescriptionId: exercise.id, number: box.number, weight, count });
		if (logged.ok) await closeSheet();
		else problem = logged.problem;
		saving = false;
	}
</script>

<Sheet label={`${exercise.exercise}, Set ${box.number}`} wholeAtOnce>
	<form onsubmit={log} novalidate autocomplete="off" {@attach enterMovesOn}>
		<h2>{exercise.exercise}</h2>
		<p class="set">Set {box.number}</p>
		<div class="fields">
			<label class="text-field">
				Weight
				<span class="weight">
					<input
						inputmode="decimal"
						bind:value={weight}
						{@attach (field: HTMLElement) => focusWhenOpen(field)}
					/>
					<span class="unit" aria-hidden="true">kg</span>
				</span>
			</label>
			<label class="text-field">
				{exercise.timed ? 'Seconds' : 'Reps'}
				<input inputmode={exercise.timed ? 'numeric' : 'decimal'} bind:value={count} />
			</label>
		</div>
		<p class="problem" role="alert">{problem}</p>
		<div class="log"><WideButton variant="primary" type="submit">Log</WideButton></div>
	</form>
</Sheet>

<style>
	h2,
	p {
		margin: 0;
	}
	h2 {
		font-size: 19px;
		overflow-wrap: anywhere;
	}
	.set {
		margin: 4px 0 16px;
		color: var(--muted);
	}
	.fields {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	.text-field {
		min-width: 0;
		font-size: 14px;
		color: var(--muted);
	}
	.text-field input {
		width: 100%;
		min-width: 0;
		scroll-margin-bottom: 96px;
		font-family: var(--font-num);
	}
	.weight {
		position: relative;
	}
	.weight input {
		padding-right: 40px;
	}
	.unit {
		position: absolute;
		top: 50%;
		right: 12px;
		transform: translateY(-50%);
	}
	.log {
		position: sticky;
		bottom: 0;
		background: var(--raised);
	}
	.problem {
		min-height: 2lh;
		margin-top: 8px;
		font-size: 14px;
		line-height: 1.43;
		color: var(--danger);
	}
</style>
