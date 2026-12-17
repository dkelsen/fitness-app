<!--
	PROTOTYPE (issue #12): the top of the Program page: Workout Days per week (a number
	field), and the Workout Days to pick from: name tabs in one row that scrolls sideways.
	"+ Day" adds a Workout Day and opens it. "Edit" opens the sheet to rename, reorder and
	delete Workout Days. While a Cycle runs, both explain the lock.
-->
<script lang="ts">
	import NumberField from './NumberField.svelte';
	import { addDay, locked, setPerWeek, shapeChange, type Program } from './data.svelte.js';

	let {
		prog,
		tab = $bindable(),
		onedit
	}: { prog: Program; tab: number; onedit: () => void } = $props();

	const isLocked = $derived(locked(prog));

	function add() {
		shapeChange(prog, () => {
			addDay(prog);
			tab = prog.days.length - 1;
		});
	}
	function per(to: number) {
		shapeChange(prog, () => setPerWeek(prog, to));
	}
</script>

<div class="summary" class:dim={isLocked}>
	<NumberField
		layout="inline"
		label="Workout Days per week"
		suffix="days"
		value={prog.perWeek}
		set={per}
		max={7}
	/>
</div>
<div class="sect">
	<span class="label">Workout Days</span>
	<button class="edit" onclick={onedit}>Edit</button>
</div>
<div class="scroller">
	<div class="tabs">
		{#each prog.days as d, i (d.id)}
			<button class="tab" class:on={i === tab} onclick={() => (tab = i)}>
				<span class="tn">{i + 1}</span>{d.name}
			</button>
		{/each}
		<button class="tab add" class:dim={isLocked} onclick={add}>+ Day</button>
	</div>
</div>

<style>
	.summary {
		margin: 0 -8px 8px 0;
		padding: 4px 0;
		border-top: 1px solid var(--line);
		border-bottom: 1px solid var(--line);
	}
	.dim {
		opacity: 0.5;
	}
	.sect {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin: 4px 0 8px;
	}
	.edit {
		color: var(--accent);
		font-size: 14px;
		font-weight: 500;
		min-height: 48px;
		padding: 0 12px;
		margin-right: -12px;
	}
	/* One row that scrolls sideways; the right edge fades to show there is more. */
	.scroller {
		margin: 0 -16px 12px;
		mask-image: linear-gradient(to right, #000 85%, transparent);
	}
	.tabs {
		display: flex;
		gap: 6px;
		overflow-x: auto;
		padding: 0 16px;
		scrollbar-width: none;
	}
	.tab {
		flex: none;
		min-height: 48px;
		padding: 0 14px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		font-weight: 600;
	}
	.tab.on {
		background: var(--accent);
		color: var(--accent-ink);
		border-color: var(--accent);
	}
	.tab.add {
		border-style: dashed;
		color: var(--accent);
		font-weight: 500;
	}
	.tn {
		font: 11px var(--font-num);
		opacity: 0.6;
		margin-right: 6px;
	}
</style>
