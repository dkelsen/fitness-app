<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import { keepFocusNear, noteRowsNear } from '#lib/components/focus.js';
	import { listKeys } from '#lib/components/list-keys.js';
	import { collapse } from '#lib/components/motion.js';
	import OverflowMenu from '#lib/components/OverflowMenu.svelte';
	import SwipeRow from '#lib/components/SwipeRow.svelte';
	import { devicePrograms } from '#lib/device-store.js';
	import { ACTION_ICONS, itemAction } from '#lib/exercises/item-action.js';
	import { takeReturning } from '#lib/exercises/row-motion.js';
	import { showProblem } from '#lib/problem/problem.svelte.js';
	import { showSnackbar } from '#lib/snackbar/snackbar.svelte.js';
	import { programMenu } from './program-menu.js';
	import { daysLine, type Program, type ProgramLibrary, type ProgramMenuItem } from './programs.js';

	let {
		program,
		dim = false,
		cycleItem,
		onrename
	}: {
		program: Program;
		dim?: boolean;
		cycleItem?: ProgramMenuItem;
		onrename?: () => void;
	} = $props();

	let library = $state<ProgramLibrary>();
	onMount(async () => {
		library = await devicePrograms();
	});

	const action = $derived(library && itemAction(library, program));

	async function duplicate() {
		if (!library) return;
		const result = await library.duplicate(program.id);
		if (!result.ok) {
			showProblem({ headline: "Couldn't duplicate", text: result.problem });
			return;
		}
		const copy = result.id;
		showSnackbar({
			text: `${result.name} created`,
			subject: result.name,
			action: {
				label: 'Open',
				run: () => goto(resolve('/programs/[program]', { program: copy }))
			}
		});
	}

	let box = $state<HTMLElement>();
	let removing = false;

	function keepFocus(remove: () => Promise<boolean>): () => Promise<boolean> {
		const removeAndCollapse = async () => {
			removing = true;
			const removed = await remove();
			removing = removed;
			return removed;
		};
		return () => {
			const item = box?.closest<HTMLElement>('.progrow');
			return item ? keepFocusNear(item, '.progrow', removeAndCollapse) : removeAndCollapse();
		};
	}
</script>

{#snippet line()}
	<a
		class="row state-layer"
		class:dim
		draggable="false"
		href={resolve('/programs/[program]', { program: program.id })}
		onclick={(event) => noteRowsNear(event.currentTarget, '.progrow')}
	>
		<span class="name">{program.name}</span>
		<span class="support">
			{#if program.cycleRunning}<span class="run">Cycle running ·</span>{/if}
			{daysLine(program)}
		</span>
	</a>
{/snippet}

<div
	class="row-item"
	in:collapse={{ when: () => takeReturning(program.id) }}
	out:collapse={{ when: () => removing }}
>
	{#if action}
		<SwipeRow
			class="progrow"
			label={action.label}
			name={program.name}
			icon={ACTION_ICONS[action.kind]}
			danger={action.danger}
			run={keepFocus(action.run)}
		>
			<div class="with-menu" bind:this={box} {@attach listKeys('.progrow')}>
				{@render line()}
				<OverflowMenu
					name={`row-menu:${program.id}`}
					label={`More actions for ${program.name}`}
					items={programMenu({
						cycle: cycleItem,
						rename: onrename && { label: 'Rename', run: onrename },
						duplicate,
						remove: { label: action.label, danger: action.danger, run: keepFocus(action.run) }
					})}
				/>
			</div>
		</SwipeRow>
	{:else}
		<div class="progrow plain" {@attach listKeys('.progrow')}>{@render line()}</div>
	{/if}
</div>

<style>
	:global(.progrow) {
		margin-inline: calc(-1 * var(--page-margin));
	}
	.plain {
		padding-right: var(--page-margin);
		background: var(--bg);
	}
	.with-menu {
		display: flex;
		align-items: center;
		gap: 8px;
		padding-right: calc(var(--page-margin) - 12px);
	}
	.row {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 2px;
		min-height: 72px;
		padding: 12px 0 12px var(--page-margin);
		text-decoration: none;
		color: inherit;
	}
	:global(.row-item + .row-item) {
		border-top: 1px solid var(--line);
	}
	.name {
		font-size: 17px;
		font-weight: 500;
		overflow-wrap: anywhere;
	}
	.support {
		font-size: 14px;
		color: var(--muted);
	}
	.run {
		color: var(--accent);
	}
	.dim .name {
		color: var(--muted);
	}
</style>
