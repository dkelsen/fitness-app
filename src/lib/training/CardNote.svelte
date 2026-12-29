<script lang="ts">
	import { closeSheet, isSheetOpen, openSheet } from '#lib/navigation/navigation.js';
	import NoteDialog from './NoteDialog.svelte';
	import NoteSheet from './NoteSheet.svelte';

	let {
		name,
		title,
		exercise,
		note,
		editable,
		onsave
	}: {
		name: 'exercise-note' | 'session-note';
		title: string;
		exercise: string;
		note: string;
		editable: boolean;
		onsave: (note: string) => Promise<string | undefined>;
	} = $props();

	const editor = $derived(`${name}-edit` as const);
	let start = $state('');
	let draft = $state('');

	export function read() {
		void openSheet(name);
	}

	export function edit() {
		start = draft = note;
		void openSheet(editor);
	}

	async function editInstead() {
		await closeSheet();
		edit();
	}

	async function save(typed: string) {
		const problem = typed === start ? undefined : await onsave(typed);
		if (problem) return problem;
		start = typed;
		await closeSheet();
	}
</script>

{#if isSheetOpen(name)}
	<NoteSheet
		{name}
		{title}
		{exercise}
		{note}
		onedit={editable ? () => void editInstead() : undefined}
	/>
{/if}

{#if isSheetOpen(editor)}
	<NoteDialog name={editor} {title} {exercise} {start} bind:draft onsave={save} />
{/if}
