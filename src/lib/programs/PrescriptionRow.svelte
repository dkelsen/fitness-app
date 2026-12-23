<script lang="ts">
	import OverflowMenu, { type MenuItem } from '#lib/components/OverflowMenu.svelte';
	import { listKeys } from '#lib/components/list-keys.js';
	import SwipeRow from '#lib/components/SwipeRow.svelte';
	import { ACTION_ICONS } from '#lib/exercises/item-action.js';
	import type { Prescription } from './programs.js';
	import { supportLineOf } from './row-text.js';

	let {
		prescription,
		readonly = false,
		lifted = false,
		grouped = false,
		menu,
		onopen,
		ongrab,
		onremove
	}: {
		prescription: Prescription;
		readonly?: boolean;
		lifted?: boolean;
		grouped?: boolean;
		menu: MenuItem[];
		onopen: () => void;
		ongrab: (event: PointerEvent) => void;
		onremove: () => Promise<boolean>;
	} = $props();
	let height = $state(0);
</script>

{#snippet text()}
	<span class="letter">{prescription.label}</span>
	<span class="text">
		<span class="name" class:dim={readonly}>{prescription.exercise}</span>
		<span class="plan">{supportLineOf(prescription)}</span>
	</span>
{/snippet}

{#if readonly}
	<div class="line" class:grouped><div class="open">{@render text()}</div></div>
{:else}
	<SwipeRow
		label="Delete"
		name={prescription.exercise}
		icon={ACTION_ICONS.delete}
		danger
		run={onremove}
	>
		<div
			class="line"
			class:lifted
			class:grouped
			class:tall={height > 88}
			data-rx-row
			bind:clientHeight={height}
			{@attach listKeys('[data-rx-row]')}
		>
			<button class="open" data-list-stop onclick={onopen}>{@render text()}</button>
			<span
				class="grip"
				role="button"
				tabindex="-1"
				aria-label="Drag to reorder"
				onpointerdown={ongrab}
			>
				<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
					<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" />
				</svg>
			</span>
			<OverflowMenu
				name={`row-menu:${prescription.id}`}
				label={`More actions for ${prescription.exercise}`}
				items={menu}
			/>
		</div>
	</SwipeRow>
{/if}

<style>
	.line {
		position: relative;
		display: flex;
		align-items: center;
		padding-right: calc(var(--page-margin) - 12px);
		background: var(--bg);
	}
	.line.tall {
		align-items: flex-start;
	}
	.line.lifted {
		background: var(--raised);
	}
	.line.grouped {
		box-shadow: inset 2px 0 var(--accent);
	}
	.grouped .letter {
		color: var(--accent);
	}
	.open {
		flex: 1;
		min-width: 0;
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 72px;
		margin-left: calc(var(--page-margin) + 44px);
		padding: 8px 0;
		text-align: left;
	}
	.letter {
		position: absolute;
		left: var(--page-margin);
		width: 24px;
		text-align: center;
		pointer-events: none;
		font: 13px var(--font-num);
		color: var(--muted);
	}
	.text {
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.name {
		font-size: 17px;
		font-weight: 500;
		overflow-wrap: anywhere;
	}
	.name.dim {
		color: var(--muted);
	}
	.plan {
		font-size: 14px;
		color: var(--muted);
		overflow-wrap: anywhere;
	}
	.grip {
		flex: none;
		display: grid;
		place-items: center;
		width: 48px;
		height: 48px;
		color: var(--muted);
		touch-action: none;
		cursor: grab;
	}
	.grip svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 3.5;
		stroke-linecap: round;
	}
</style>
