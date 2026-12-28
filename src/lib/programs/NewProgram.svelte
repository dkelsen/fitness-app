<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { devicePrograms } from '#lib/device-store.js';
	import { closeSheet, goToPage, isSheetOpen, openSheet } from '#lib/navigation/navigation.js';
	import ProgramDialog from './ProgramDialog.svelte';
	import type { Program, ProgramDraft } from './programs.js';

	let { programs }: { programs: readonly Program[] } = $props();

	const START: ProgramDraft = { name: '', perWeek: 3 };
	let draft = $state<ProgramDraft>({ ...START });
	let from = $state<DOMRect>();

	$effect(() => {
		if (!isSheetOpen('program-add')) from = undefined;
	});

	export function open(origin?: DOMRect) {
		draft = { ...START };
		from = origin;
		void openSheet('program-add');
	}

	async function create(saved: ProgramDraft): Promise<string | undefined> {
		const result = await (await devicePrograms()).create(saved);
		if (!result.ok) return result.problem;
		await closeSheet();
		await goToPage('programs');
		await goto(resolve('/programs/[program]', { program: result.id }));
	}
</script>

{#if isSheetOpen('program-add')}
	<ProgramDialog title="New Program" start={START} bind:draft {programs} {from} onsave={create} />
{/if}
