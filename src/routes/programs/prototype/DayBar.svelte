<!--
	PROTOTYPE (issue #12): the top of the Program page: Workout Days per week, and the
	Workout Days to pick from. Three looks (?variant=), same behaviour:
	A "Scrolling tabs": a summary line, then name tabs in one row that scrolls sideways.
	B "Numbered strip": per week as 1–7 boxes; days as numbered squares (7 + "+" fit on
	  one row), and the picked day's name as a heading.
	C "Wrapping chips": name chips that wrap onto more lines, per week inline.
	"+ Day" adds a Workout Day and opens it. "Edit" opens the sheet to rename, reorder and
	delete Workout Days. While a Cycle runs, both explain the lock.
-->
<script lang="ts">
	import { addDay, locked, setPerWeek, shapeChange, variant, type Program } from './data.svelte.js';

	let {
		prog,
		tab = $bindable(),
		onedit
	}: { prog: Program; tab: number; onedit: () => void } = $props();

	const isLocked = $derived(locked(prog));
	const look = $derived(variant());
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

{#snippet perStepper()}
	<span class="mini" class:dim={isLocked}>
		<button aria-label="Fewer per week" onclick={() => per(prog.perWeek - 1)}>−</button>
		<b>{prog.perWeek}</b>
		<button aria-label="More per week" onclick={() => per(prog.perWeek + 1)}>+</button>
	</span>
{/snippet}

{#snippet editBtn()}
	<button class="edit" onclick={onedit}>Edit</button>
{/snippet}

{#if look === 'A'}
	<div class="summary">
		<span>{plural(n, 'Workout Day')}, trained</span>
		{@render perStepper()}
		<span>per week</span>
	</div>
	<div class="sect">
		<span class="label">Workout Days</span>
		{@render editBtn()}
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
{:else if look === 'B'}
	<div class="sect">
		<span class="label">Workout Days per week</span>
	</div>
	<div class="seg" class:dim={isLocked}>
		{#each [1, 2, 3, 4, 5, 6, 7] as k (k)}
			<button class:on={prog.perWeek === k} onclick={() => per(k)}>{k}</button>
		{/each}
	</div>
	<div class="sect">
		<span class="label">Rotation · {plural(n, 'Workout Day')}</span>
		{@render editBtn()}
	</div>
	<div class="strip">
		{#each prog.days as d, i (d.id)}
			<button class:on={i === tab} aria-label={d.name} onclick={() => (tab = i)}>{i + 1}</button>
		{/each}
		<button class="add" class:dim={isLocked} aria-label="Add a Workout Day" onclick={add}>+</button>
	</div>
	{#if prog.days[tab]}
		<input class="dayname" bind:value={prog.days[tab].name} aria-label="Workout Day name" />
	{/if}
{:else}
	<div class="sect">
		<span class="label">{plural(n, 'Workout Day')}</span>
		<span class="inline">
			{@render perStepper()}
			<span class="label">per week</span>
		</span>
	</div>
	<div class="chips">
		{#each prog.days as d, i (d.id)}
			<button class="tab" class:on={i === tab} onclick={() => (tab = i)}>
				<span class="tn">{i + 1}</span>{d.name}
			</button>
		{/each}
		<button class="tab add" class:dim={isLocked} onclick={add}>+ Day</button>
		{@render editBtn()}
	</div>
{/if}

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
	.inline {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.edit {
		color: var(--accent);
		font-size: 14px;
		font-weight: 500;
		padding: 4px 0 4px 8px;
	}
	/* A: one row that scrolls sideways; the right edge fades to show there is more. */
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
	/* B */
	.seg {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		overflow: hidden;
		margin-bottom: 16px;
	}
	.seg button {
		padding: 9px 0;
		font: 15px var(--font-num);
		color: var(--muted);
	}
	.seg button + button {
		border-left: 1px solid var(--line);
	}
	.seg button.on {
		background: var(--accent);
		color: var(--accent-ink);
		font-weight: 700;
	}
	.strip {
		display: flex;
		gap: 6px;
	}
	.strip button {
		width: 40px;
		height: 40px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		font: 16px var(--font-num);
	}
	.strip button.on {
		background: var(--accent);
		border-color: var(--accent);
		color: var(--accent-ink);
		font-weight: 700;
	}
	.strip .add {
		border-style: dashed;
		color: var(--accent);
		font-size: 20px;
	}
	.dayname {
		display: block;
		width: 100%;
		background: none;
		border: 0;
		border-bottom: 1px dashed transparent;
		color: var(--ink);
		font: 700 24px var(--font-ui);
		padding: 12px 0 8px;
	}
	.dayname:focus {
		outline: none;
		border-bottom-color: var(--dim);
	}
	/* C: chips wrap onto more lines, nothing hides off-screen. */
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		align-items: center;
		margin-bottom: 12px;
	}
</style>
