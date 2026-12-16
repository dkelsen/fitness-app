<!--
	PROTOTYPE (issue #12) variant A, "Drill down + edit sheet": one Workout Day as its own
	page. Rows read like the plan ("3 × 8–10"); a lime bracket joins a Superset. Tap a row to
	edit it in a sheet. "+ Add Exercise" is docked at the thumb. Variants B and C have no
	Workout Day page: they show the Program page.
-->
<script lang="ts">
	import { page } from '$app/state';
	import PrototypeSwitcher from '#lib/components/PrototypeSwitcher.svelte';
	import { openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import {
		addPrescription,
		exercise,
		labels,
		linkedToNext,
		program,
		range,
		variant,
		VARIANT_NAMES,
		VARIANTS
	} from '../../prototype/data.svelte.js';
	import ExercisePicker from '../../prototype/ExercisePicker.svelte';
	import PrescriptionSheet from '../../prototype/PrescriptionSheet.svelte';
	import ProgramB from '../../prototype/ProgramB.svelte';
	import ProgramC from '../../prototype/ProgramC.svelte';

	const prog = $derived(program(page.params.program));
	const index = $derived(prog?.days.findIndex((d) => d.id === page.params.day) ?? -1);
	const day = $derived(prog?.days[index]);
	const letters = $derived(day ? labels(day) : []);

	let editing = $state(0);
	function edit(i: number) {
		editing = i;
		void openSheet('proto-presc');
	}
</script>

{#if prog && day && variant() === 'A'}
	<main>
		<div class="label">{prog.name} · Day {index + 1}</div>
		<input class="title name" bind:value={day.name} aria-label="Workout Day name" />

		{#each day.items as item, i (item.id)}
			{@const ex = exercise(item.exerciseId)}
			{@const inSet = !!item.superset}
			{@const first = inSet && day.items[i - 1]?.superset !== item.superset}
			{@const last = inSet && !linkedToNext(day, i)}
			{#if first}<div class="ss-label">Superset</div>{/if}
			<button
				class="row"
				class:ss={inSet}
				class:first
				class:last
				class:gap={!inSet && i > 0}
				onclick={() => edit(i)}
			>
				<span class="letter">{letters[i]}</span>
				<span class="main">
					<span class="ex">{ex.name}</span>
					{#if item.note}<span class="note">{item.note}</span>{/if}
				</span>
				<span class="dose">{item.sets} × {range(item)}</span>
			</button>
		{/each}
		{#if !day.items.length}
			<p class="empty">No Exercises yet. Add the first one below.</p>
		{/if}
	</main>
	<div class="dock">
		<button class="addex" onclick={() => openSheet('proto-pick')}>+ Add Exercise</button>
	</div>

	{#if openSheetName() === 'proto-pick'}
		<ExercisePicker dayName={day.name} onpick={(id) => addPrescription(day, id)} />
	{/if}
	{#if openSheetName() === 'proto-presc' && day.items[editing]}
		<PrescriptionSheet {day} index={editing} onmove={(i) => (editing = i)} />
	{/if}
{:else if prog && variant() === 'B'}
	<ProgramB {prog} />
{:else if prog && variant() === 'C'}
	<ProgramC {prog} />
{:else}
	<main>No such Workout Day (a reload resets the prototype).</main>
{/if}

<PrototypeSwitcher variants={VARIANTS} names={VARIANT_NAMES} />

<style>
	main {
		padding: 24px 20px 40px;
	}
	.name {
		display: block;
		width: 100%;
		background: none;
		border: 0;
		color: var(--ink);
		padding: 0;
		margin: 4px 0 20px;
		font-family: var(--font-ui);
	}
	.name:focus {
		outline: none;
	}
	.row {
		display: flex;
		align-items: center;
		gap: 12px;
		width: 100%;
		text-align: left;
		padding: 12px 0;
	}
	.row.gap {
		border-top: 1px solid var(--line);
	}
	.row.ss {
		border-left: 2px solid var(--accent);
		padding-left: 10px;
	}
	.row.ss.first {
		border-top: 0;
	}
	.ss-label {
		font: 11px var(--font-num);
		color: var(--accent);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		padding: 10px 0 2px 12px;
		border-left: 2px solid var(--accent);
		border-top: 1px solid var(--line);
		margin-top: 0;
	}
	.letter {
		font: 12px var(--font-num);
		color: var(--muted);
		width: 20px;
	}
	.main {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
	}
	.ex {
		font-size: 17px;
		font-weight: 500;
	}
	.note {
		color: var(--muted);
		font-size: 13px;
	}
	.dose {
		font: 15px var(--font-num);
	}
	.empty {
		color: var(--muted);
	}
	.dock {
		position: sticky;
		bottom: 0;
		padding: 12px 20px;
		background: var(--bg);
	}
	.addex {
		width: 100%;
		padding: 14px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		text-align: left;
		color: var(--accent);
	}
</style>
