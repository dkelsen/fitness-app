<!--
	PROTOTYPE (issue #12): a Program's ⋮ menu, as a sheet with menu rows (no menu component
	yet). The same items on the Programs list and on the Program page, and every swipe action
	is here too. An item that cannot be used now stays in the menu, disabled, with the reason.
	Rename is a second step in the same sheet, never a sheet on a sheet.
-->
<script lang="ts">
	import Sheet from '#lib/components/Sheet.svelte';
	import { closeSheet } from '#lib/navigation/navigation.js';
	import RenameForm from './RenameForm.svelte';
	import { duplicate, locked, removeProgram, restoreProgram, type Program } from './data.svelte.js';

	let {
		prog,
		onduplicated,
		onremoved
	}: {
		prog: Program;
		onduplicated?: (copy: Program) => void;
		onremoved?: () => void;
	} = $props();

	let step = $state<'menu' | 'rename'>('menu');
	const isLocked = $derived(locked(prog));

	async function act(run: () => void) {
		await closeSheet();
		run();
	}
</script>

<Sheet label="{prog.name} actions">
	{#if step === 'rename'}
		<RenameForm
			title="Rename Program"
			label="Program name"
			value={prog.name}
			onback={() => (step = 'menu')}
			oncancel={() => closeSheet()}
			onrename={(name: string) => act(() => (prog.name = name))}
		/>
	{:else}
		<div class="label">{prog.name}</div>
		<div class="menu" role="menu">
			<button role="menuitem" onclick={() => (step = 'rename')}>Rename</button>
			<button role="menuitem" onclick={() => act(() => onduplicated?.(duplicate(prog)))}>
				Duplicate
			</button>
			{#if prog.archived}
				<button role="menuitem" onclick={() => act(() => restoreProgram(prog))}>Restore</button>
			{:else}
				<button
					role="menuitem"
					disabled={!prog.used || isLocked}
					onclick={() => act(() => removeProgram(prog) && onremoved?.())}
				>
					Archive
					{#if isLocked}<small>End the Cycle first</small>
					{:else if !prog.used}<small>Only once a Cycle has run it</small>{/if}
				</button>
			{/if}
			<button
				role="menuitem"
				class="del"
				disabled={prog.used || isLocked}
				onclick={() => act(() => removeProgram(prog) && onremoved?.())}
			>
				Delete
				{#if prog.used}<small>A Cycle has run it: Archive keeps its history</small>
				{:else if isLocked}<small>End the Cycle first</small>{/if}
			</button>
		</div>
	{/if}
</Sheet>

<style>
	.menu {
		display: flex;
		flex-direction: column;
		margin: 4px -20px 0;
	}
	button {
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: flex-start;
		min-height: 52px;
		padding: 8px 20px;
		font-size: 17px;
		text-align: left;
	}
	button:disabled {
		color: var(--dim);
	}
	button:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: -2px;
	}
	.del:not(:disabled) {
		color: var(--danger);
	}
	small {
		font-size: 12px;
		color: var(--muted);
	}
</style>
