<script lang="ts">
	import { untrack } from 'svelte';
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import { closeSheet } from '#lib/navigation/navigation.js';
	import { NO_NAME } from './programs.js';

	let {
		headline,
		start,
		onsave
	}: {
		headline: string;
		start: string;
		onsave: (name: string) => Promise<string | undefined>;
	} = $props();

	const id = $props.id();
	let name = $state(untrack(() => start));
	let error = $state('');
	let saving = false;
	let selectOnFocus = true;

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (saving) return;
		if (!name.trim()) {
			error = NO_NAME;
			return;
		}
		saving = true;
		error = (await onsave(name)) ?? '';
		saving = false;
	}
</script>

<BasicDialog {headline}>
	{#snippet field()}
		<form id="{id}-form" class="field" novalidate onsubmit={submit}>
			<label class="label" for="{id}-input">Workout Day name</label>
			<input
				id="{id}-input"
				bind:value={name}
				autocomplete="off"
				enterkeyhint="done"
				aria-invalid={!!error}
				aria-describedby={error ? `${id}-error` : undefined}
				oninput={() => (error = '')}
				onfocus={(event) => {
					if (selectOnFocus) event.currentTarget.select();
					selectOnFocus = false;
				}}
			/>
			{#if error}<p class="warn" id="{id}-error" role="alert">{error}</p>{/if}
		</form>
	{/snippet}
	<button class="btn" type="button" onclick={() => void closeSheet()}>Cancel</button>
	<button class="btn" type="submit" form="{id}-form">Save</button>
</BasicDialog>

<style>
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
</style>
