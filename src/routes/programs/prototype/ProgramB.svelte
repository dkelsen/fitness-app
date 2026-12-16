<!--
	PROTOTYPE (issue #12) variant B, "One page, all inline": the whole Program on one
	scrolling page. Every Workout Day is a section; every Prescription row has its controls
	right there (sets stepper, range fields, note). Between two rows a small chip links them
	into a Superset. No sheets except the Exercise picker.
-->
<script lang="ts">
	import { openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import ExercisePicker from './ExercisePicker.svelte';
	import ProgramActions from './ProgramActions.svelte';
	import ProgramHeader from './ProgramHeader.svelte';
	import {
		addDay,
		addPrescription,
		exercise,
		linkedToNext,
		move,
		removePrescription,
		shapeChange,
		tidy,
		toggleLink,
		type Program,
		type WorkoutDay
	} from './data.svelte.js';

	let { prog }: { prog: Program } = $props();
	let pickingFor = $state<WorkoutDay>();

	function pick(day: WorkoutDay) {
		pickingFor = day;
		void openSheet('proto-pick');
	}
	function shift(day: WorkoutDay, i: number, to: number) {
		move(day.items, i, to);
		tidy(day);
	}
</script>

<main>
	<ProgramHeader {prog} />

	{#each prog.days as day, d (day.id)}
		<section>
			<div class="dayhead">
				<span class="n">{d + 1}</span>
				<input class="dayname" bind:value={day.name} aria-label="Workout Day name" />
				<span class="tools">
					<button
						disabled={d === 0}
						onclick={() => shapeChange(prog, () => move(prog.days, d, d - 1))}
					>
						↑
					</button>
					<button
						disabled={d === prog.days.length - 1}
						onclick={() => shapeChange(prog, () => move(prog.days, d, d + 1))}
					>
						↓
					</button>
					<button class="x" onclick={() => shapeChange(prog, () => prog.days.splice(d, 1))}>
						✕
					</button>
				</span>
			</div>

			{#each day.items as item, i (item.id)}
				{@const ex = exercise(item.exerciseId)}
				<div class="presc" class:ss={!!item.superset}>
					<div class="top">
						<span class="ex">{ex.name}</span>
						<span class="mini">
							<button disabled={i === 0} onclick={() => shift(day, i, i - 1)}>↑</button>
							<button disabled={i === day.items.length - 1} onclick={() => shift(day, i, i + 1)}>
								↓
							</button>
							<button class="x" onclick={() => removePrescription(day, i)}>✕</button>
						</span>
					</div>
					<div class="ctrl">
						<span class="stepper">
							<button onclick={() => (item.sets = Math.max(1, item.sets - 1))}>−</button>
							<b>{item.sets}</b>
							<button onclick={() => (item.sets = Math.min(10, item.sets + 1))}>+</button>
						</span>
						<span class="times">×</span>
						<input type="number" inputmode="numeric" bind:value={item.low} />
						<span>–</span>
						<input type="number" inputmode="numeric" bind:value={item.high} />
						<span class="unit">{ex.timed ? 's' : 'reps'}</span>
					</div>
					<input class="note" placeholder="Prescription Note…" bind:value={item.note} />
				</div>
				{#if i < day.items.length - 1}
					<button class="link" class:on={linkedToNext(day, i)} onclick={() => toggleLink(day, i)}>
						{linkedToNext(day, i) ? '⛓ superset' : '+ superset'}
					</button>
				{/if}
			{/each}
			<button class="addex" onclick={() => pick(day)}>+ Add Exercise to {day.name}</button>
		</section>
	{/each}

	<button class="addday" onclick={() => shapeChange(prog, () => addDay(prog))}>
		+ Add Workout Day
	</button>

	<ProgramActions {prog} />
</main>

{#if openSheetName() === 'proto-pick' && pickingFor}
	{@const day = pickingFor}
	<ExercisePicker dayName={day.name} onpick={(id) => addPrescription(day, id)} />
{/if}

<style>
	main {
		padding: 24px 16px 40px;
	}
	section {
		margin-bottom: 28px;
	}
	.dayhead {
		display: flex;
		align-items: center;
		gap: 10px;
		padding-bottom: 8px;
		border-bottom: 2px solid var(--ink);
		margin-bottom: 8px;
		position: sticky;
		top: 0;
		background: var(--bg);
		z-index: 2;
		padding-top: 8px;
	}
	.n {
		font: 14px var(--font-num);
		color: var(--accent);
	}
	.dayname {
		flex: 1;
		min-width: 0;
		background: none;
		border: 0;
		color: var(--ink);
		font: 700 24px var(--font-ui);
		padding: 0;
	}
	.tools,
	.mini {
		display: flex;
		gap: 4px;
	}
	.tools button,
	.mini button {
		width: 30px;
		height: 30px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		font-size: 13px;
	}
	button:disabled {
		color: var(--dim);
	}
	.x {
		color: var(--danger);
	}
	.presc {
		background: var(--surface);
		border-radius: var(--radius);
		padding: 10px 12px;
		border-left: 3px solid transparent;
	}
	.presc.ss {
		border-left-color: var(--accent);
	}
	.top {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 8px;
	}
	.ex {
		font-weight: 600;
	}
	.ctrl {
		display: flex;
		align-items: center;
		gap: 6px;
		margin-top: 8px;
		font-family: var(--font-num);
	}
	.stepper {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.stepper button {
		width: 32px;
		height: 32px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
	}
	.times,
	.unit {
		color: var(--muted);
	}
	.ctrl input {
		width: 52px;
		text-align: center;
	}
	input {
		background: var(--bg);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		color: var(--ink);
		padding: 6px;
		font: 15px var(--font-num);
	}
	.note {
		width: 100%;
		margin-top: 8px;
		font: 13px var(--font-ui);
		border-style: dashed;
	}
	.link {
		display: block;
		margin: 2px 0 2px 12px;
		padding: 4px 8px;
		font: 11px var(--font-num);
		color: var(--dim);
	}
	.link.on {
		color: var(--accent);
	}
	.addex,
	.addday {
		width: 100%;
		text-align: left;
		padding: 12px;
		margin-top: 8px;
		color: var(--accent);
		border: 1px dashed var(--line);
		border-radius: var(--radius);
	}
	.addday {
		border-style: solid;
	}
</style>
