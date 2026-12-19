<!--
	Focused search, full screen (the default on phones): a flat header at the top with ←
	(Back) at the start, the text field and, once there is text, ✕ to clear it, and a
	divider under it. The results go below (`children`), in a list. Opened from a tap on
	the search bar, pass the bar's box as `from`: search grows out of it (a container
	transform), with ← and the text where the bar's icon and hint were. Open it with openSheet(name) and render it while
	isSheetOpen(name), so Back closes it; ← and Esc close it the same way (`onclose`). It
	puts the cursor in the field on open, unless it opens again with results (`focus`
	false), so the keyboard stays down. Enter hides the keyboard and keeps the text. Tab
	stays inside. Opened from no search bar (an "Add …" row), pass `appBar`: the header then
	takes the top app bar's place, with ← and the text where a page's ← and title are.
	Source: https://m3.material.io/components/search/guidelines.
-->
<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { keepTabInside } from './focus.js';
	import { motionMs } from './motion.js';

	let {
		hint,
		query = $bindable(''),
		focus = true,
		from,
		appBar = false,
		onclose,
		children
	}: {
		/** The hint text, also the field's name for screen readers. */
		hint: string;
		/** The typed text. */
		query?: string;
		/** Whether the field takes the cursor on open. */
		focus?: boolean;
		/** The search bar's box, when a tap on it opened search. */
		from?: DOMRect;
		/** No search bar opened it: the header sits where the top app bar is. */
		appBar?: boolean;
		/** Closes search, as Back does. */
		onclose: () => void;
		/** The results for `query`. */
		children: Snippet;
	} = $props();

	let box = $state<HTMLDivElement>();
	let input = $state<HTMLInputElement>();
	/** Focus came by Tab: show the focus outline on the field (a tap or an open does not). */
	let tabbed = $state(false);

	onMount(() => {
		const opener = document.activeElement;
		if (from && box) grow(box, from);
		if (focus) input?.focus();
		else box?.focus();
		return () => {
			// Once the page under search is no longer inert.
			setTimeout(() => {
				if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
			});
		};
	});

	/** The container transform: the view's shape grows from the search bar to the screen. */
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
	class:app-bar={appBar}
	role="dialog"
	aria-modal="true"
	aria-label={hint}
	tabindex="-1"
	bind:this={box}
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
	<div class="results">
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
		/* Clear of the notch (the top safe area). */
		padding-top: var(--safe-top);
		background: var(--bg);
	}
	/* Without a bar to grow from (search opens again with results): a fade. */
	.view:not(.grows) {
		animation: fade var(--motion-effects-duration) var(--motion-effects);
	}
	/* The flat header of M3's full-screen search view, at the search app bar's place: ← and
	   the text where the bar's search icon and hint are, and a divider under it. The bar
	   sits 24px in from the top and sides, and its icon 16px into it; the 48px ← centres
	   its icon there, so it starts 28px in. */
	.bar {
		flex: none;
		display: flex;
		align-items: center;
		height: 88px;
		padding: 24px calc(var(--page-margin) + 4px) 8px;
		box-shadow: inset 0 -1px 0 var(--line);
	}
	/* As the top app bar with ← (TopAppBar): ← 4px in, the text 8px after it. */
	.app-bar .bar {
		gap: 4px;
		height: var(--top-bar-height);
		padding: 0 4px;
	}
	.app-bar input {
		padding-left: 4px;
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
	/* The caret shows focus. A field always matches :focus-visible, so the outline shows
	   only when Tab brought focus here (the app's keyboard focus style). */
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
