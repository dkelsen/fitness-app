<script lang="ts">
	import { tick } from 'svelte';
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import { enterMovesOn } from '#lib/components/enter-next.js';
	import { refocusPageWhenLost } from '#lib/components/focus.js';
	import FullScreenDialog from '#lib/components/FullScreenDialog.svelte';
	import NumberField from '#lib/components/NumberField.svelte';
	import Radio from '#lib/components/Radio.svelte';
	import { deviceTraining } from '#lib/device-store.js';
	import {
		closeSheet,
		goToPage,
		isSheetOpen,
		openSheet,
		openSheetName
	} from '#lib/navigation/navigation.js';
	import { isFinishFirst } from '#lib/problem/finish-first.js';
	import { showFinishFirst } from '#lib/problem/problem.svelte.js';
	import { closeSpentSnackbar } from '#lib/snackbar/snackbar.svelte.js';
	import {
		MAX_CYCLE_WEEKS,
		STARTING_CYCLE_WEEKS,
		startProblems,
		type CycleDraft,
		type CycleProblems,
		type StartableProgram
	} from './training.js';

	let { programs }: { programs: readonly StartableProgram[] } = $props();

	let start = $state<CycleDraft>({ programId: undefined, weeks: STARTING_CYCLE_WEEKS });
	let draft = $state<CycleDraft>({ programId: undefined, weeks: STARTING_CYCLE_WEEKS });
	let errors = $state<CycleProblems>({});
	let failed = $state<string>();
	let saved = false;
	let form = $state<HTMLFormElement>();

	export function open(programId?: string) {
		start = { programId, weeks: STARTING_CYCLE_WEEKS };
		draft = { ...start };
		errors = {};
		saved = false;
		void openSheet('cycle-start');
	}

	const dirty = () =>
		!saved && (draft.programId !== start.programId || draft.weeks !== start.weeks);

	function showPicked(list: HTMLElement) {
		list.querySelector('label:has(:checked)')?.scrollIntoView({ block: 'nearest' });
	}

	async function save() {
		if (saved) return;
		failed = undefined;
		errors = startProblems(draft);
		if (errors.program || errors.weeks) {
			await tick();
			form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus({ preventScroll: true });
			form?.querySelector('[role="alert"]')?.parentElement?.scrollIntoView({ block: 'start' });
			return;
		}
		saved = true;
		const result = await (await deviceTraining()).start({ ...draft });
		if (!result.ok) {
			saved = false;
			if (isFinishFirst(result)) return showFinishFirst(result);
			failed = result.problem;
			await openSheet('save-failed');
			return;
		}
		await closeSpentSnackbar();
		await closeSheet();
		await goToPage('home');
		refocusPageWhenLost();
	}
</script>

{#if isSheetOpen('cycle-start')}
	<FullScreenDialog
		name="cycle-start"
		title="Start a Cycle"
		save="Start"
		{dirty}
		keep={() => {}}
		onsave={() => void save()}
	>
		<form
			class="body"
			bind:this={form}
			{@attach enterMovesOn}
			novalidate
			onsubmit={(event) => {
				event.preventDefault();
				void save();
			}}
		>
			<div
				role="radiogroup"
				class="programs"
				{@attach showPicked}
				aria-labelledby="cycle-program"
				aria-describedby={errors.program ? 'cycle-program-error' : undefined}
			>
				<div class="label" id="cycle-program">Program <span aria-hidden="true">*</span></div>
				{#if errors.program}
					<p class="warn" id="cycle-program-error" role="alert">{errors.program}</p>
				{/if}
				{#each programs as program (program.id)}
					<label class="state-layer">
						<span class="text">
							<span>{program.name}</span>
							<span class="support">
								{program.perWeek} Cycle Day{program.perWeek === 1 ? '' : 's'} per Cycle Week
							</span>
						</span>
						<Radio
							name="cycle-program"
							value={program.id}
							checked={draft.programId === program.id}
							aria-invalid={!!errors.program}
							onchange={() => {
								draft.programId = program.id;
								errors.program = undefined;
							}}
						/>
					</label>
				{/each}
			</div>
			<NumberField
				label="Cycle Weeks"
				value={draft.weeks}
				set={(weeks: number | undefined) => {
					draft.weeks = weeks;
					errors.weeks = undefined;
				}}
				max={MAX_CYCLE_WEEKS}
				required
				error={errors.weeks}
			/>
			<p class="hint"><span aria-hidden="true">*</span> Required</p>
		</form>
	</FullScreenDialog>
{/if}

{#if openSheetName() === 'save-failed' && failed}
	<BasicDialog headline="Couldn't start the Cycle" text={failed}>
		<button class="btn" onclick={() => void closeSheet()}>Keep editing</button>
	</BasicDialog>
{/if}

<style>
	.body {
		display: flex;
		flex-direction: column;
		gap: 28px;
	}
	.body > :global(*) {
		scroll-margin-top: var(--dialog-body-top);
	}
	.programs {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	label {
		display: flex;
		align-items: center;
		gap: 16px;
		min-height: 64px;
		margin: 0 calc(-1 * var(--page-margin));
		padding: 8px var(--page-margin);
		scroll-margin-block-end: calc(16px + var(--safe-bottom));
		cursor: pointer;
	}
	label:has(:global(input:focus-visible)) {
		outline: 2px solid var(--accent);
		outline-offset: -2px;
	}
	.text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		overflow-wrap: anywhere;
	}
	.support {
		font-size: 14px;
		color: var(--muted);
	}
	.warn {
		margin: 0;
		font-size: 14px;
		color: var(--danger);
	}
	.hint {
		margin: 0;
		font-size: 13px;
		color: var(--muted);
	}
</style>
