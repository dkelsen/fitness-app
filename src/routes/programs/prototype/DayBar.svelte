<!--
	PROTOTYPE (issue #12): the top of the Program page: Workout Days per week, and the
	Workout Days to pick from. A summary line, then name tabs in one row that scrolls sideways.
	"+ Day" adds a Workout Day and opens it. "Edit" opens the sheet to rename, reorder and
	delete Workout Days. While a Cycle runs, both explain the lock.
-->
<script lang="ts">
	import { addDay, locked, setPerWeek, shapeChange, type Program } from './data.svelte.js';

	let {
		prog,
		tab = $bindable(),
		onedit
	}: { prog: Program; tab: number; onedit: () => void } = $props();

	const isLocked = $derived(locked(prog));
	const n = $derived(prog.days.length);

	function add() {
		shapeChange(prog, () => {
			addDay(prog);
			tab = prog.days.length - 1;
		});
	}
	function per(to: number) {
		shapeChange(prog, () => setPerWeek(prog, to));
	}
	const plural = (k: number, word: string) => `${k} ${word}${k === 1 ? '' : 's'}`;
</script>

<div class="summary">
	<span>{plural(n, 'Workout Day')}, trained</span>
	<span class="mini" class:dim={isLocked}>
		<button aria-label="Fewer per week" onclick={() => per(prog.perWeek - 1)}>−</button>
		<b>{prog.perWeek}</b>
		<button aria-label="More per week" onclick={() => per(prog.perWeek + 1)}>+</button>
	</span>
	<span>per week</span>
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
		display: flex;
		align-items: center;
		gap: 8px;
		flex-wrap: wrap;
		color: var(--muted);
		font-size: 15px;
		padding: 4px 0 16px;
	}
	.mini {
		display: inline-flex;
		align-items: center;
		border: 1px solid var(--line);
		border-radius: 999px;
		font-family: var(--font-num);
	}
	.mini button {
		width: 32px;
		height: 30px;
		color: var(--muted);
		font-size: 16px;
	}
	.mini b {
		min-width: 14px;
		text-align: center;
		color: var(--ink);
	}
	.dim,
	.dim button {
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
		padding: 4px 0 4px 8px;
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
		padding: 8px 12px;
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
