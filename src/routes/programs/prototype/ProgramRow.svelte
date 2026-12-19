<!--
	PROTOTYPE (issue #12): one Program in a list, as an M3 list item like an Exercise row: the
	name, then its Workout Days and Workout Days per week as supporting text, and a ⋮ menu as
	the one trailing element. The ⋮ menu holds Duplicate and the Program's one remove action
	(Delete, Archive or Restore); the swipe does the remove action. The Program a Cycle runs
	says so and has no remove action.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import OverflowMenu, { type MenuItem } from '#lib/components/OverflowMenu.svelte';
	import SwipeRow from '#lib/components/SwipeRow.svelte';
	import { ACTION_ICONS } from '#lib/exercises/item-action.js';
	import {
		ACTION_LABEL,
		duplicate,
		locked,
		programAction,
		runProgramAction,
		type Program
	} from './data.svelte.js';

	let { prog, dim = false }: { prog: Program; dim?: boolean } = $props();

	const action = $derived(programAction(prog));
	const items = $derived<MenuItem[]>([
		...(prog.archived ? [] : [{ label: 'Duplicate', run: () => duplicate(prog) }]),
		...(action ? [{ label: ACTION_LABEL[action], danger: action === 'delete', run: act }] : [])
	]);

	function act() {
		return Promise.resolve(runProgramAction(prog));
	}
</script>

{#snippet line()}
	<div class="with-menu">
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- prototype -->
		<a class="row" class:dim draggable="false" href={`${resolve('/programs')}/${prog.id}`}>
			<span class="name">{prog.name}</span>
			<span class="support">
				{#if locked(prog)}<span class="run">Cycle running ·</span>{/if}
				{prog.days.length} Workout Days · {prog.perWeek} per week
			</span>
		</a>
		<OverflowMenu name={`row-menu:${prog.id}`} label={`More actions for ${prog.name}`} {items} />
	</div>
{/snippet}

{#if action}
	<SwipeRow
		class="progrow"
		label={ACTION_LABEL[action]}
		icon={ACTION_ICONS[action]}
		danger={action === 'delete'}
		run={act}
	>
		{@render line()}
	</SwipeRow>
{:else}
	<div class="progrow">{@render line()}</div>
{/if}

<style>
	.with-menu {
		display: flex;
		align-items: center;
	}
	.row {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 2px;
		min-height: 72px;
		padding: 12px 0;
		text-decoration: none;
		color: inherit;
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
