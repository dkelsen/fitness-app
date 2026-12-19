<!--
	PROTOTYPE (issue #12): add or edit a Program in the shared full-screen dialog: its name
	and Workout Days per week (1 to 7). The FAB on Programs grows into it to add one; Edit on a
	Program's page opens it to edit. While a Cycle runs the Program, Workout Days per week is
	fixed and not shown. The draft belongs to the page, so it lives through Back and
	"Discard changes?".
-->
<script lang="ts">
	import FullScreenDialog from '#lib/components/FullScreenDialog.svelte';
	import NumberField from './NumberField.svelte';
	import type { ProgramDraft } from './data.svelte.js';

	let {
		title,
		start,
		draft = $bindable(),
		perWeekFixed = false,
		from,
		onsave
	}: {
		title: string;
		/** The values the dialog opened with, to tell if anything changed. */
		start: ProgramDraft;
		draft: ProgramDraft;
		perWeekFixed?: boolean;
		/** The FAB's box, so the dialog grows out of it. */
		from?: DOMRect;
		onsave: (draft: ProgramDraft) => void;
	} = $props();

	let errors = $state<{ name?: string; perWeek?: string }>({});

	/** Set on a Save that passes, so the dialog closes without asking. */
	let saved = false;
	const dirty = () => !saved && (draft.name !== start.name || draft.perWeek !== start.perWeek);

	function save() {
		const found: typeof errors = {};
		if (!draft.name.trim()) found.name = 'Enter a name.';
		if (!perWeekFixed && !(draft.perWeek >= 1 && draft.perWeek <= 7))
			found.perWeek = 'Enter 1 to 7 Workout Days.';
		errors = found;
		if (Object.keys(found).length) return;
		saved = true;
		onsave({ name: draft.name.trim(), perWeek: draft.perWeek });
	}
</script>

<FullScreenDialog name="proto-program" {title} {dirty} keep={() => {}} {from} onsave={save}>
	<form
		class="body"
		novalidate
		onsubmit={(event) => {
			event.preventDefault();
			save();
		}}
	>
		<div class="field">
			<label class="label" for="program-name">Name <span aria-hidden="true">*</span></label>
			<input
				id="program-name"
				bind:value={draft.name}
				autocomplete="off"
				required
				aria-invalid={!!errors.name}
				aria-describedby={errors.name ? 'program-name-error' : undefined}
				{@attach (element: HTMLInputElement) => {
					if (start.name) return;
					const timer = setTimeout(() => element.focus(), 50);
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
				set={(n: number) => (draft.perWeek = n)}
				max={7}
				error={errors.perWeek}
			/>
		{/if}
		<p class="hint"><span aria-hidden="true">*</span> Required</p>
	</form>
</FullScreenDialog>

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
