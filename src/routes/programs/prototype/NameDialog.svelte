<!--
	PROTOTYPE (issue #12): name one thing in a basic dialog (rename-single-field.md): a
	headline, one text field filled with the current name, selected and focused, then Cancel
	and the verb ("Rename", "Add"). An empty name shows its error under the field; the verb
	stays enabled. Open it with openSheet('proto-name'), so Back closes it.
-->
<script lang="ts">
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import { closeSheet } from '#lib/navigation/navigation.js';

	let {
		headline,
		label,
		value,
		verb,
		onname
	}: {
		headline: string;
		/** The field's label, such as "Workout Day name". */
		label: string;
		value: string;
		verb: string;
		onname: (name: string) => void;
	} = $props();

	// The field starts from the current name, then belongs to the Owner.
	// svelte-ignore state_referenced_locally
	let name = $state(value);
	let error = $state('');
	const id = $props.id();

	async function submit(event?: SubmitEvent) {
		event?.preventDefault();
		const trimmed = name.trim();
		if (!trimmed) {
			error = 'Enter a name.';
			return;
		}
		await closeSheet();
		onname(trimmed);
	}
</script>

<BasicDialog {headline}>
	{#snippet body()}
		<form id="{id}-form" class="field" novalidate onsubmit={submit}>
			<label class="label" for="{id}-input">{label}</label>
			<input
				id="{id}-input"
				bind:value={name}
				autocomplete="off"
				enterkeyhint="done"
				aria-invalid={!!error}
				aria-describedby={error ? `${id}-error` : undefined}
				oninput={() => (error = '')}
				{@attach (element: HTMLInputElement) => {
					element.focus();
					element.select();
				}}
			/>
			{#if error}<p class="warn" id="{id}-error" role="alert">{error}</p>{/if}
		</form>
	{/snippet}
	<button class="btn" onclick={() => void closeSheet()}>Cancel</button>
	<button class="btn" type="submit" form="{id}-form">{verb}</button>
</BasicDialog>

<style>
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
	input {
		font: 500 17px var(--font-ui);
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
</style>
