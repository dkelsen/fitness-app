<script lang="ts">
	import OverflowMenu, { type MenuItem } from '#lib/components/OverflowMenu.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { DRAG_ICON } from '#lib/components/icons.js';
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
		onmove,
		onremove
	}: {
		prescription: Prescription;
		readonly?: boolean;
		lifted?: boolean;
		grouped?: boolean;
		menu: MenuItem[];
		onopen: (from?: DOMRect) => void;
		ongrab: (event: PointerEvent) => void;
		onmove?: (way: 'up' | 'down') => void;
		onremove: () => Promise<boolean>;
	} = $props();
	let height = $state(0);

	function openMenu(grip: HTMLElement) {
		grip.parentElement?.querySelector<HTMLElement>('button[aria-haspopup="menu"]')?.click();
	}

	function gripActions(grip: HTMLElement) {
		function keydown(event: KeyboardEvent) {
			if (event.key === 'Enter' || event.key === ' ') {
				event.preventDefault();
				openMenu(grip);
				return;
			}
			const way = { ArrowUp: 'up', ArrowDown: 'down' }[event.key] as 'up' | 'down' | undefined;
			if (!way || !onmove) return;
			event.preventDefault();
			onmove(way);
		}
		function click(event: MouseEvent) {
			if (event.detail === 0) openMenu(grip);
		}
		grip.addEventListener('keydown', keydown);
		grip.addEventListener('click', click);
		return () => {
			grip.removeEventListener('keydown', keydown);
			grip.removeEventListener('click', click);
		};
	}
</script>

{#snippet text()}
	<span class="letter" aria-hidden="true">{prescription.label}</span>
	<span class="text">
		<span class="name" class:dim={readonly || prescription.exerciseArchived}>
			{prescription.exercise}
		</span>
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
			class:tall={height > 72}
			data-rx-row
			bind:clientHeight={height}
			{@attach listKeys('[data-rx-row]')}
		>
			<button
				class="open state-layer"
				data-list-stop
				aria-label={grouped
					? `${prescription.exercise}, ${supportLineOf(prescription)}, Superset ${prescription.label}`
					: undefined}
				onclick={(event) => onopen(event.currentTarget.parentElement?.getBoundingClientRect())}
			>
				{@render text()}
			</button>
			<span
				class="grip state-layer"
				role="button"
				tabindex="-1"
				data-list-stop
				aria-label="Reorder {prescription.exercise}"
				onpointerdown={ongrab}
				{@attach gripActions}
			>
				<Icon icon={DRAG_ICON} />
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
		gap: 8px;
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
		align-self: stretch;
		display: flex;
		align-items: center;
		gap: 20px;
		min-height: 72px;
		padding: 12px 0 12px var(--page-margin);
		text-align: left;
	}
	.line:has(> .open:focus-visible) {
		outline: 2px solid var(--accent);
		outline-offset: -2px;
	}
	.line > .open:focus-visible {
		outline: none;
	}
	.tall .open {
		align-items: flex-start;
	}
	.letter {
		flex: none;
		width: 24px;
		text-align: center;
		pointer-events: none;
		font: 13px/24px var(--font-num);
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
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		overflow: hidden;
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
</style>
