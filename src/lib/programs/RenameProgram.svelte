<script lang="ts">
	import { devicePrograms } from '#lib/device-store.js';
	import { closeSheet, isSheetOpen, openSheet } from '#lib/navigation/navigation.js';
	import { showProblem } from '#lib/problem/problem.svelte.js';
	import NameDialog from './NameDialog.svelte';
	import { draftProblems, SAVE_FAILED, type Program } from './programs.js';

	let { programs }: { programs: readonly Program[] } = $props();

	let opened = $state<Program>();
	const program = $derived(programs.find(({ id }) => id === opened?.id) ?? opened);

	export function open(target: Program) {
		opened = target;
		void openSheet('program-rename');
	}

	async function rename(target: Program, name: string): Promise<string | undefined> {
		const library = await devicePrograms();
		const result = await library.edit(target.id, { name, perWeek: target.perWeek });
		if (result.ok) await closeSheet();
		else if (result.problem !== SAVE_FAILED) return result.problem;
		else showProblem({ headline: "Couldn't save the Program", text: result.problem });
	}
</script>

{#if program && isSheetOpen('program-rename')}
	<NameDialog
		headline="Rename Program"
		label="Name"
		confirm="Rename"
		start={program.name}
		problem={(name: string) =>
			draftProblems({ name, perWeek: program.perWeek }, programs, program).name}
		onsave={(name: string) => rename(program, name)}
	/>
{/if}
