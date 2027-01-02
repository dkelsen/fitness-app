<script lang="ts" module>
	export interface MenuItem {
		label: string;
		run: () => unknown;
		disabled?: boolean;
		danger?: boolean;
		checked?: boolean;
	}
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { createAttachmentKey } from 'svelte/attachments';
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import { closeSheet, openSheet, openSheetName, type Sheet } from '#lib/navigation/navigation.js';
	import { navHeight } from './cover.svelte.js';
	import { focusOnReturn, giveFocus } from './focus.js';
	import Icon from './Icon.svelte';
	import { CHECK_ICON } from './icons.js';
	import { exit, guardSecondTap } from './motion.js';
	import { registerMenu } from './menus-on-page.svelte.js';
	import { swallowClickOfPress } from './outside-press.js';
	import { actOnlyOnOwnPress } from './press-origin.js';
	import Tooltip from './Tooltip.svelte';
	import { TooltipState } from './tooltip.svelte.js';

	let {
		name,
		items,
		label = 'More actions',
		trigger
	}: {
		name: Sheet;
		items: MenuItem[];
		label?: string;
		trigger?: Snippet<[HTMLButtonAttributes]>;
	} = $props();
	const id = $props.id();

	let button = $state<HTMLButtonElement>();
	const tooltip = new TooltipState();
	const sheet = $derived(`${name}:${id}` as Sheet);
	const open = $derived(openSheetName() === sheet);

	$effect(() => registerMenu(sheet));
	let top = $state(0);
	let right = $state(0);
	let above = $state(false);
	let menu = $state<HTMLElement>();

	$effect(() => {
		if (!open || !button) return;
		const rect = button.getBoundingClientRect();
		const height = menu?.offsetHeight ?? items.length * 48 + 16;
		const navTop = innerHeight - navHeight();
		const below = rect.bottom + 4 + height <= navTop;
		above = !below;
		top = below ? rect.bottom + 4 : rect.top - 4 - height;
		right = innerWidth - rect.right;
	});

	$effect(() => (open ? guardSecondTap() : undefined));

	let wasOpen = false;
	$effect(() => {
		const now = document.activeElement;
		const lost = !now || now === document.body || !!menu?.contains(now);
		if (wasOpen && !open && lost && button?.isConnected) giveFocus(button);
		wasOpen = open;
	});

	const keepFromRow = (event: PointerEvent) => event.stopPropagation();

	function closeOnPress(event: PointerEvent) {
		keepFromRow(event);
		swallowClickOfPress(window, { keepFocus: true });
		void closeSheet();
	}

	function toggle() {
		if (open) void closeSheet();
		else void openSheet(sheet);
	}

	let picked = false;

	async function pick(item: MenuItem) {
		if (item.disabled || picked || !open) return;
		picked = true;
		guardSecondTap();
		await closeSheet();
		picked = false;
		await item.run();
	}

	const anchor = createAttachmentKey();
	const ownPress = createAttachmentKey();
	const opener: HTMLButtonAttributes = $derived({
		id: `${id}-more`,
		'aria-haspopup': 'menu',
		'aria-expanded': open,
		onclick: toggle,
		[anchor]: (element: HTMLButtonElement) => {
			button = element;
		},
		[ownPress]: actOnlyOnOwnPress
	});

	function keys(event: KeyboardEvent) {
		const list = [
			...(event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role^=menuitem]')
		];
		const at = list.indexOf(document.activeElement as HTMLElement);
		if (event.key === 'Tab') {
			void closeSheet();
			return;
		}
		if (event.key === 'Escape') {
			event.stopPropagation();
			void closeSheet();
		} else if (event.key === 'ArrowDown') list[(at + 1) % list.length]?.focus();
		else if (event.key === 'ArrowUp') list[(at - 1 + list.length) % list.length]?.focus();
		else return;
		event.preventDefault();
	}
</script>

{#if trigger}
	{@render trigger(opener)}
{:else}
	<button
		class="more state-layer"
		id="{id}-more"
		aria-label={label}
		aria-haspopup="menu"
		aria-expanded={open}
		bind:this={button}
		onclick={toggle}
		{@attach tooltip.anchor}
		{@attach actOnlyOnOwnPress}
	>
		⋮
		<Tooltip tip={tooltip} text="More actions" align="end" />
	</button>
{/if}

{#if open}
	<button class="outside" aria-label="Close menu" tabindex="-1" onpointerdown={closeOnPress}
	></button>
	<div
		class="menu"
		class:above
		role="menu"
		aria-labelledby="{id}-more"
		tabindex="-1"
		bind:this={menu}
		out:exit
		style:top="{top}px"
		style:right="{right}px"
		onkeydown={keys}
		onpointerdown={keepFromRow}
		{@attach focusOnReturn}
	>
		{#each items as item, index (item.label)}
			{#if item.danger && index > 0 && !items[index - 1].danger}
				<div class="divider" role="separator"></div>
			{/if}
			<button
				role={item.checked === undefined ? 'menuitem' : 'menuitemradio'}
				aria-checked={item.checked}
				class:danger={item.danger}
				aria-disabled={item.disabled || undefined}
				onclick={() => void pick(item)}
				{@attach (element: HTMLButtonElement) => {
					if (index === 0) giveFocus(element);
				}}
			>
				{item.label}
				{#if item.checked}<span class="check"><Icon icon={CHECK_ICON} size={18} /></span>{/if}
			</button>
		{/each}
	</div>
{/if}

<style>
	.more {
		position: relative;
		width: 48px;
		height: 48px;
		border-radius: 24px;
		font-size: 22px;
		color: var(--ink);
	}
	.outside {
		position: fixed;
		inset: 0;
		z-index: 6;
	}
	.menu {
		position: fixed;
		z-index: 7;
		min-width: 176px;
		padding: 8px 0;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		background: var(--raised);
		animation: expand var(--motion-spatial-fast) var(--motion-spatial);
	}
	.menu.above {
		animation-name: expand-up;
	}
	.divider {
		margin: 8px 0;
		border-top: 1px solid var(--line);
	}
	[role^='menuitem'] {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-xs);
		width: 100%;
		min-height: 48px;
		padding: 0 16px;
		text-align: left;
		font-size: 16px;
	}
	.danger {
		color: var(--danger);
	}
	.check {
		display: grid;
		color: var(--accent);
	}
	[role^='menuitem'][aria-disabled='true'] {
		color: var(--dim);
	}
	@keyframes expand {
		from {
			mask: linear-gradient(black, black) top / 100% 0 no-repeat;
		}
		to {
			mask: linear-gradient(black, black) top / 100% 100% no-repeat;
		}
	}
	@keyframes expand-up {
		from {
			mask: linear-gradient(black, black) bottom / 100% 0 no-repeat;
		}
		to {
			mask: linear-gradient(black, black) bottom / 100% 100% no-repeat;
		}
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.menu,
		.menu.above {
			animation: fade var(--motion-reduced-duration) linear;
		}
	}
</style>
