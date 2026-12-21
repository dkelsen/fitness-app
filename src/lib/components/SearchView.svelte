<script lang="ts">
	import { onMount, tick, type Snippet } from 'svelte';
	import { coverNav } from './cover.svelte.js';
	import { focusAfterBack, giveFocus, keepTabInside } from './focus.js';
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
					clipPath: `inset(${top}px ${right}px ${bottom}px ${left}px round ${origin.height / 2}px)`,
					backgroundColor: style.getPropertyValue('--raised')
				},
				{ clipPath: 'inset(0px 0px 0px 0px round 0px)', backgroundColor: style.backgroundColor }
			],
			{
				duration: motionMs('--motion-spatial-fast'),
				easing: style.getPropertyValue('--motion-spatial')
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
	onkeydown={keydown}
	onpointerdown={() => (tabbed = false)}
>
	<div class="bar">
		<button class="icon" aria-label="Back" onclick={onclose}>
			<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
				<path d="M20 12H4M10 6l-6 6 6 6" />
			</svg>
		</button>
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
			<button class="icon" aria-label="Clear search" onclick={clear}>
				<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
					<path d="M6 6l12 12M18 6 6 18" />
				</svg>
			</button>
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
	.icon {
		flex: none;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 48px;
		height: 48px;
		border-radius: 24px;
		color: var(--ink);
	}
	svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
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
