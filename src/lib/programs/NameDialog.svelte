<script lang="ts">
	import { untrack } from 'svelte';
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import { closeSheet } from '#lib/navigation/navigation.js';

	let {
		headline,
		label,
		confirm,
		start,
		problem,
		onsave
	}: {
		headline: string;
		label: string;
		confirm: string;
		start: string;
		problem: (name: string) => string | undefined;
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
		error = problem(name) ?? '';
		if (error) return;
		saving = true;
		error = (await onsave(name)) ?? '';
		saving = false;
	}
</script>

<BasicDialog {headline}>
	{#snippet field()}
		<form id="{id}-form" class="text-field" novalidate onsubmit={submit}>
			<label class="label" for="{id}-input">
				{label} <span aria-hidden="true">*</span>
			</label>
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
			<p class="hint"><span aria-hidden="true">*</span> Required</p>
		</form>
	{/snippet}
	<button class="btn" type="button" onclick={() => void closeSheet()}>Cancel</button>
	<button class="btn" type="submit" form="{id}-form">{confirm}</button>
</BasicDialog>
