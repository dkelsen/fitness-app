<script lang="ts">
	import { tick } from 'svelte';
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import FullScreenDialog from '#lib/components/FullScreenDialog.svelte';
	import { enterMovesOn } from '#lib/components/enter-next.js';
	import NumberField from '#lib/components/NumberField.svelte';
	import { closeSheet, openSheet, openSheetName, type Sheet } from '#lib/navigation/navigation.js';
	import {
		MAX_PER_WEEK,
		draftProblems,
		type DraftProblems,
		type Program,
		type ProgramDraft
	} from './programs.js';

	let {
		title,
		start,
		draft = $bindable(),
		programs,
		editing,
		perWeekFixed = false,
		from,
		onsave
	}: {
		title: string;
		start: ProgramDraft;
		draft: ProgramDraft;
		programs: readonly Program[];
		editing?: Program;
		perWeekFixed?: boolean;
		from?: DOMRect;
		onsave: (draft: ProgramDraft) => Promise<string | undefined>;
	} = $props();

	let errors = $state<DraftProblems>({});
	let failed = $state<string>();
	let saved = false;
	let form = $state<HTMLFormElement>();

	const sheet = $derived<Sheet>(editing ? 'program-edit' : 'program-add');

	const dirty = () => !saved && (draft.name !== start.name || draft.perWeek !== start.perWeek);

	async function save() {
		if (saved) return;
		failed = undefined;
		errors = draftProblems(draft, programs, editing);
		if (errors.name || errors.perWeek) {
			await tick();
			form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
			return;
		}
		saved = true;
		const problem = await onsave({ ...draft });
		if (problem) {
			saved = false;
			failed = problem;
			await openSheet('save-failed');
		}
	}
</script>

<FullScreenDialog name={sheet} {title} {dirty} keep={() => {}} {from} onsave={() => void save()}>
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
		<div class="field">
			<label class="label" for="program-name">Name <span aria-hidden="true">*</span></label>
			<input
				id="program-name"
				bind:value={draft.name}
				autocomplete="off"
				required
				oninput={() => (errors.name = undefined)}
				aria-invalid={!!errors.name}
				aria-describedby={errors.name ? 'program-name-error' : undefined}
				{@attach (element: HTMLInputElement) => {
					if (start.name) return;
					const timer = setTimeout(() => {
						if (openSheetName() === sheet) element.focus();
					}, 50);
					return () => clearTimeout(timer);
				}}
			/>
			{#if errors.name}
				<p class="warn" id="program-name-error" role="alert">{errors.name}</p>
			{/if}
		</div>
		{#if !perWeekFixed}
			<NumberField
				label="Workout Days per week"
				suffix="days"
				value={draft.perWeek}
				set={(perWeek: number | undefined) => {
					draft.perWeek = perWeek;
					errors.perWeek = undefined;
				}}
				max={MAX_PER_WEEK}
				required
				error={errors.perWeek}
			/>
		{/if}
		<p class="hint"><span aria-hidden="true">*</span> Required</p>
	</form>
</FullScreenDialog>

{#if openSheetName() === 'save-failed' && failed}
	<BasicDialog
		headline={editing ? "Couldn't save the Program" : "Couldn't create the Program"}
		text={failed}
	>
		<button class="btn" onclick={() => void closeSheet()}>Keep editing</button>
	</BasicDialog>
{/if}

<style>
	.body {
		display: flex;
		flex-direction: column;
		gap: 20px;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	input {
		font: 500 22px var(--font-ui);
		color: var(--ink);
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		padding: 12px;
	}
	input:focus {
		outline: none;
		border-color: var(--accent);
	}
	input[aria-invalid='true'] {
		border-color: var(--danger);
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
