<!--
	The ⋮ button and its menu of item actions (Delete, Archive, …). Open with a tap; the menu
	drops down below the button at the right, or opens above it near the bottom of the
	screen, clear of the navigation bar. A tap outside, Esc, Tab or Back closes it; focus
	then goes back to ⋮. An action that cannot be used now stays in the menu, disabled. Uses
	openSheet(name), so Back closes it like a sheet. In a top app bar, it is the last action.
-->
<script lang="ts" module>
	export interface MenuItem {
		label: string;
		run: () => unknown;
		disabled?: boolean;
		danger?: boolean;
	}
</script>

<script lang="ts">
	import { closeSheet, openSheet, openSheetName, type Sheet } from '#lib/navigation/navigation.js';

	let {
		name,
		items,
		label = 'More actions'
	}: { name: Sheet; items: MenuItem[]; label?: string } = $props();

	let button = $state<HTMLButtonElement>();
	const open = $derived(openSheetName() === name);
	let top = $state(0);
	let right = $state(0);
	/** The menu opens above ⋮, so it expands upwards, away from the bottom edge. */
	let above = $state(false);

	// Below the button, its right edge on the button's; above it when there is no room
	// below, clear of the navigation bar.
	$effect(() => {
		if (!open || !button) return;
		const rect = button.getBoundingClientRect();
		const height = items.length * 48 + 16;
		const navTop =
			document.querySelector('nav[aria-label="Main"]')?.getBoundingClientRect().top ?? innerHeight;
		const below = rect.bottom + 4 + height <= navTop;
		above = !below;
		top = below ? rect.bottom + 4 : rect.top - 4 - height;
		right = innerWidth - rect.right;
	});

	// Once the menu closes (a choice, a tap outside, Esc or Back), focus goes back to ⋮
	// unless it moved on (Tab). touch-targets-and-accessibility.md rule 9.
	let wasOpen = false;
	$effect(() => {
		const lost = !document.activeElement || document.activeElement === document.body;
		if (wasOpen && !open && lost && button?.isConnected) button.focus();
		wasOpen = open;
	});

	function toggle() {
		if (open) void closeSheet();
		else void openSheet(name);
	}

	async function pick(item: MenuItem) {
		await closeSheet();
		await item.run();
	}

	/** Up and down move between the actions that can be used; Esc closes. */
	function keys(event: KeyboardEvent) {
		const list = [
			...(event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>(
				'[role=menuitem]:not(:disabled)'
			)
		];
		const at = list.indexOf(document.activeElement as HTMLElement);
		if (event.key === 'Tab') {
			// Focus moves on as usual, and the menu closes behind it.
			void closeSheet();
			return;
		}
		if (event.key === 'Escape') void closeSheet();
		else if (event.key === 'ArrowDown') list[(at + 1) % list.length]?.focus();
		else if (event.key === 'ArrowUp') list[(at - 1 + list.length) % list.length]?.focus();
		else return;
		event.preventDefault();
	}
</script>

<button
	class="more"
	aria-label={label}
	aria-haspopup="menu"
	aria-expanded={open}
	bind:this={button}
	onclick={toggle}
>
	⋮
</button>

{#if open}
	<button class="outside" aria-label="Close menu" tabindex="-1" onclick={() => void closeSheet()}
	></button>
	<!-- svelte-ignore a11y_interactive_supports_focus -->
	<div
		class="menu"
		class:above
		role="menu"
		style:top="{top}px"
		style:right="{right}px"
		onkeydown={keys}
	>
		{#each items as item, index (item.label)}
			<button
				role="menuitem"
				class:danger={item.danger}
				disabled={item.disabled}
				onclick={() => void pick(item)}
				{@attach (element: HTMLButtonElement) => {
					if (index === items.findIndex((first) => !first.disabled)) element.focus();
				}}
			>
				{item.label}
			</button>
		{/each}
	</div>
{/if}

<style>
	.more {
		width: 48px;
		height: 48px;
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
		/* Expands along one axis, away from the nearest edge (motion-and-transitions.md rule 5). */
		animation: expand var(--motion-effects-duration) var(--motion-effects);
	}
	.menu.above {
		animation-name: expand-up;
	}
	[role='menuitem'] {
		display: block;
		width: 100%;
		min-height: 48px;
		padding: 0 16px;
		text-align: left;
		font-size: 16px;
	}
	.danger {
		color: var(--danger);
	}
	[role='menuitem']:disabled {
		color: var(--dim);
	}
	@keyframes expand {
		from {
			clip-path: inset(0 0 100% 0);
		}
		to {
			clip-path: inset(0 0 0 0);
		}
	}
	@keyframes expand-up {
		from {
			clip-path: inset(100% 0 0 0);
		}
		to {
			clip-path: inset(0 0 0 0);
		}
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
	/* Reduced motion: a short fade, no expand (motion-and-transitions.md rule 7). */
	@media (prefers-reduced-motion: reduce) {
		.menu,
		.menu.above {
			animation: fade var(--motion-reduced-duration) linear;
		}
	}
</style>
