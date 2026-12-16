<!--
	PROTOTYPE (issue #12) variant A, "Drill down + edit sheet": the Program page lists the
	Rotation; a Workout Day opens as its own page. "Edit order" shows ↑ ↓ ✕ on the rows.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import ProgramActions from './ProgramActions.svelte';
	import ProgramHeader from './ProgramHeader.svelte';
	import { addDay, exercise, move, shapeChange, withVariant, type Program } from './data.svelte.js';

	let { prog }: { prog: Program } = $props();
	let editing = $state(false);
</script>

<main>
	<ProgramHeader {prog} />

	<div class="bar">
		<span class="label">Rotation · {prog.days.length} Workout Days</span>
		<button class="link" onclick={() => shapeChange(prog, () => (editing = !editing))}>
			{editing ? 'Done' : 'Edit order'}
		</button>
	</div>

	{#each prog.days as day, i (day.id)}
		<div class="row">
			<span class="n">{i + 1}</span>
			{#if editing}
				<span class="name">{day.name}</span>
				<span class="tools">
					<button onclick={() => move(prog.days, i, i - 1)} disabled={i === 0}>↑</button>
					<button onclick={() => move(prog.days, i, i + 1)} disabled={i === prog.days.length - 1}>
						↓
					</button>
					<button class="x" onclick={() => prog.days.splice(i, 1)}>✕</button>
				</span>
			{:else}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- prototype -->
				<a href={withVariant(resolve('/programs') + `/${prog.id}/${day.id}`)}>
					<span class="name">{day.name}</span>
					<span class="sum">
						{day.items.length
							? day.items.map((x) => exercise(x.exerciseId).name).join(', ')
							: 'No Exercises yet'}
					</span>
				</a>
				<span class="chev">›</span>
			{/if}
		</div>
	{/each}

	<button class="add" onclick={() => shapeChange(prog, () => addDay(prog))}>
		+ Add Workout Day
	</button>

	<ProgramActions {prog} />
</main>

<style>
	main {
		padding: 24px 20px 40px;
	}
	.bar {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 4px;
	}
	.link {
		color: var(--accent);
		font-size: 14px;
	}
	.row {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 14px 0;
	}
	.row + .row {
		border-top: 1px solid var(--line);
	}
	.n {
		font: 14px var(--font-num);
		color: var(--accent);
		width: 16px;
	}
	a {
		flex: 1;
		min-width: 0;
		text-decoration: none;
		display: flex;
		flex-direction: column;
	}
	.name {
		flex: 1;
		font-size: 22px;
		font-weight: 600;
	}
	.sum {
		color: var(--muted);
		font-size: 13px;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.chev {
		color: var(--dim);
		font-size: 22px;
	}
	.tools {
		display: flex;
		gap: 6px;
	}
	.tools button {
		width: 36px;
		height: 36px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
	}
	.tools button:disabled {
		color: var(--dim);
	}
	.x {
		color: var(--danger);
	}
	.add {
		margin-top: 8px;
		width: 100%;
		text-align: left;
		padding: 14px 0;
		color: var(--accent);
		border-top: 1px solid var(--line);
	}
</style>
