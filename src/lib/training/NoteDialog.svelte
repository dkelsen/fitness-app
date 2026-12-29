<script lang="ts">
	import BasicDialog from '#lib/components/BasicDialog.svelte';
	import { focusWhenOpen } from '#lib/components/focus.js';
	import FullScreenDialog from '#lib/components/FullScreenDialog.svelte';
	import NoteField from '#lib/exercises/NoteField.svelte';
	import { closeSheet, openSheet, openSheetName, type Sheet } from '#lib/navigation/navigation.js';

	let {
		name,
		title,
		exercise,
		start,
		draft = $bindable(),
		onsave
	}: {
		name: Sheet;
		title: string;
		exercise: string;
		start: string;
		draft: string;
		onsave: (note: string) => Promise<string | undefined>;
	} = $props();

	let failed = $state<string>();
	let saved = false;

	async function save() {
		if (saved) return;
		saved = true;
		failed = await onsave(draft);
		if (!failed) return;
		saved = false;
		await openSheet('save-failed');
	}
</script>

<FullScreenDialog
	{name}
	{title}
	subtitle={exercise}
	dirty={() => !saved && draft !== start}
	keep={() => {}}
	onsave={() => void save()}
>
	<NoteField
		label="Note"
		bind:value={draft}
		field={(element: HTMLElement) => focusWhenOpen(element, () => openSheetName() === name)}
	/>
</FullScreenDialog>

{#if openSheetName() === 'save-failed' && failed}
	<BasicDialog headline={`Couldn't save the ${title}`} text={failed}>
		<button class="btn" onclick={() => void closeSheet()}>Keep editing</button>
	</BasicDialog>
{/if}
