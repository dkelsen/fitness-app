<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { LINK_ICON } from '#lib/components/icons.js';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { closeSheet, goToPage, openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import BusyDialog from '../../lifting/prototype/BusyDialog.svelte';
	import StartCycleDialog from '../../lifting/prototype/StartCycleDialog.svelte';
	import type { Rx } from '../../lifting/prototype/data.js';
	import {
		app,
		cycleProgram,
		exerciseOf,
		inProgress,
		programOf,
		rangeText,
		supersetLabels
	} from '../../lifting/prototype/state.svelte.js';

	const program = $derived(programOf(page.params.id ?? ''));
	let starting = $state(false);
	let before: typeof app.cycle;
	const running = $derived(inProgress());

	function supersets(list: Rx[]) {
		const labels = supersetLabels(list);
		const result: { rx: Rx; label: string }[][] = [];
		list.forEach((rx, at) => {
			if (list[at - 1]?.supersetWithNext) result.at(-1)!.push({ rx, label: labels[at] });
			else result.push([{ rx, label: labels[at] }]);
		});
		return result;
	}

	function start() {
		if (running) void openSheet('lifting:busy');
		else if (app.cycle) void openSheet('lifting:end-cycle');
		else void open();
	}

	async function open() {
		before = app.cycle;
		starting = true;
		await openSheet('lifting:start-cycle');
	}

	async function end() {
		await closeSheet();
		await open();
	}

	async function resume() {
		await goToPage('home');
		await goto(resolve('/lifting'));
	}

	$effect(() => {
		if (!starting || openSheetName() || app.cycle === before) return;
		starting = false;
		void goToPage('home');
	});
</script>

<Scaffold title={program?.name ?? 'Nothing here'} subtitle="Program" back>
	{#if program}
		<p class="lead">{program.perWeek} Workout Days per Cycle Week</p>
		<button class="primary state-layer" onclick={start}>Start a Cycle</button>
		{#each program.days as day (day.id)}
			<h2 class="label sec">{day.name}</h2>
			<ul>
				{#each supersets(day.rx) as group (group[0].rx.id)}
					<li>
						{#each group as { rx, label }, at (rx.id)}
							{@const exercise = exerciseOf(rx.exerciseId)}
							<div class="entry">
								<span class="letter">{label}</span>
								<span class="text">
									<span class="name">{exercise.name}</span>
									<span class="plan">{rx.sets} × {rangeText(rx, exercise.timed)}</span>
								</span>
								{#if at}
									<span class="link" role="img" aria-label="Superset">
										<Icon icon={LINK_ICON} size={16} />
									</span>
								{/if}
							</div>
						{/each}
					</li>
				{/each}
			</ul>
		{/each}
	{/if}
</Scaffold>

{#if openSheetName() === 'lifting:start-cycle' || (openSheetName() === 'discard' && starting)}
	<StartCycleDialog picked={program?.id} />
{/if}

{#if openSheetName() === 'lifting:busy' && running}
	<BusyDialog name={running.name} {resume} />
{/if}

{#if openSheetName() === 'lifting:end-cycle'}
	<BasicDialog
		headline="End the {cycleProgram()?.name} Cycle?"
		text="Only one Cycle runs at a time. It ends when the new one starts, and its Workout Days not done keep no status."
	>
		<button class="btn" onclick={() => void closeSheet()}>Cancel</button>
		<button class="btn danger" onclick={() => void end()}>End Cycle</button>
	</BasicDialog>
{/if}

<style>
	.primary {
		width: 100%;
		min-height: 56px;
		border-radius: var(--radius);
		background: var(--accent);
		color: var(--accent-ink);
		font-weight: 700;
	}
	h2.sec {
		margin: 28px calc(-1 * var(--page-margin)) 0;
		padding: 0 var(--page-margin) 8px;
		border-bottom: 1px solid var(--line);
	}
	ul {
		margin: 0 calc(-1 * var(--page-margin));
		padding: 0;
		list-style: none;
	}
	li {
		border-bottom: 1px solid var(--line);
	}
	.entry {
		position: relative;
		display: flex;
		align-items: center;
		gap: 20px;
		min-height: 72px;
		padding: 12px var(--page-margin);
	}
	.letter {
		flex: none;
		width: 24px;
		text-align: center;
		font: 13px/24px var(--font-num);
		color: var(--letter-colour);
	}
	.link {
		position: absolute;
		top: 0;
		left: calc(var(--page-margin) + 4px);
		display: flex;
		transform: translateY(-50%);
		color: var(--accent);
	}
	.text {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.name {
		font-size: 17px;
		font-weight: 500;
	}
	.plan {
		font-size: 14px;
		color: var(--muted);
	}
</style>
