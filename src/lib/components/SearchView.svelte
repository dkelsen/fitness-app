<script lang="ts">
	import { BACK_ICON, CLOSE_ICON } from './icons.js';
	import { onMount, tick, type Snippet } from 'svelte';
	import { coverNav } from './cover.svelte.js';
	import { focusAfterBack, focusOnReturn, giveFocus, keepTabInside } from './focus.js';
	import IconButton from './IconButton.svelte';
	import { exit, motionMs } from './motion.js';

	let {
		hint,
		query = $bindable(''),
		focus = true,
		resultLeft,
		from,
		returnTo,
		onclose,
		children
	}: {
		hint: string;
		query?: string;
		focus?: boolean;
		resultLeft?: string;
		from?: DOMRect;
		returnTo?: () => HTMLElement | undefined;
		onclose: () => void;
		children: Snippet;
	} = $props();

	let box = $state<HTMLDivElement>();
	let input = $state<HTMLInputElement>();
	let tabbed = $state(false);

	onMount(() => {
		const opener = document.activeElement;
		if (from && box) grow(box, from);
		if (focus) input?.focus();
		else if (box && resultLeft) focusAfterBack(resultLeft, box);
		else box?.focus();
		return () => {
			void tick().then(() => {
				const back =
					opener instanceof HTMLElement &&
					opener !== document.body &&
					opener.tagName !== 'MAIN' &&
					opener.isConnected
						? opener
						: returnTo?.();
				if (back) giveFocus(back);
			});
		};
	});

	function grow(element: HTMLElement, origin: DOMRect) {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const size = element.getBoundingClientRect();
		const top = origin.top - size.top;
		const left = origin.left - size.left;
		const bottom = size.bottom - origin.bottom;
		const right = size.right - origin.right;
		const style = getComputedStyle(element);
		element.animate(
			[
				{
					clipPath: `inset(${top}px ${right}px ${bottom}px ${left}px round ${origin.height / 2}px)`
				},
				{ clipPath: 'inset(0px 0px 0px 0px round 0px)' }
			],
			{
				duration: motionMs('--motion-search-enter-duration'),
				easing: style.getPropertyValue('--motion-search-enter')
			}
		);
		element.animate(
			[
				{ backgroundColor: style.getPropertyValue('--raised') },
				{ backgroundColor: style.backgroundColor }
			],
			{
				duration: motionMs('--motion-effects-duration'),
				easing: style.getPropertyValue('--motion-effects')
			}
		);
	}

	function keydown(event: KeyboardEvent) {
		if (event.key === 'Tab') tabbed = true;
		if (event.key === 'Escape') {
			event.preventDefault();
			onclose();
		} else if (box) keepTabInside(event, box);
	}

	function clear() {
		query = '';
		input?.focus();
	}
</script>

<div
	class="view"
	class:grows={!!from}
	role="dialog"
	aria-modal="true"
	aria-label={hint}
	tabindex="-1"
	bind:this={box}
	out:exit
	{@attach coverNav}
	{@attach focusOnReturn}
	onkeydown={keydown}
	onpointerdown={() => (tabbed = false)}
>
	<div class="bar">
		<IconButton label="Back" icon={BACK_ICON} onclick={onclose} />
		<input
			type="search"
			aria-label={hint}
			placeholder={hint}
			enterkeyhint="search"
			autocomplete="off"
			bind:value={query}
			bind:this={input}
			class:tabbed
			onkeydown={(event) => event.key === 'Enter' && input?.blur()}
		/>
		{#if query}
			<IconButton label="Clear search" icon={CLOSE_ICON} align="end" onclick={clear} />
		{/if}
	</div>
	<div
		class="results"
		onpointerdown={(event) => event.pointerType !== 'mouse' && input?.blur()}
		role="presentation"
	>
		{@render children()}
	</div>
</div>

<style>
	.view {
		position: fixed;
		inset: 0;
		z-index: 4;
		display: flex;
		flex-direction: column;
		padding-top: var(--safe-top);
		background: var(--bg);
	}
	.view:not(.grows) {
		animation: fade var(--motion-effects-duration) var(--motion-effects);
	}
	.bar {
		flex: none;
		display: flex;
		align-items: center;
		height: 88px;
		padding: 24px calc(var(--page-margin) + 4px) 8px;
		box-shadow: inset 0 -1px 0 var(--line);
	}
	input {
		flex: 1;
		min-width: 0;
		height: 48px;
		padding: 0;
		font: 16px var(--font-ui);
		color: var(--ink);
		background: none;
		border: 0;
	}
	input::placeholder {
		color: var(--muted);
	}
	input:focus {
		outline: none;
	}
	input.tabbed:focus {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
		border-radius: 4px;
	}
	input::-webkit-search-cancel-button {
		appearance: none;
	}
	.results {
		flex: 1;
		overflow-y: auto;
		padding: 8px var(--page-margin) calc(32px + var(--safe-bottom));
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.view,
		.view:not(.grows) {
			animation: fade var(--motion-reduced-duration) linear;
		}
	}
</style>
