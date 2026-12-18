<!--
	Focused search, full screen (the default on phones): the bar at the top with ← (Back) at
	the start, the text field and, once there is text, ✕ to clear it. The results go below
	(`children`), in a list. Open it with openSheet(name) and render it while
	isSheetOpen(name), so Back closes it; ← and Esc close it the same way (`onclose`). It
	puts the cursor in the field on open, unless it opens again with results (`focus`
	false), so the keyboard stays down. Enter hides the keyboard and keeps the text. Tab
	stays inside. Source: https://m3.material.io/components/search/guidelines.
-->
<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { keepTabInside } from './focus.js';

	let {
		hint,
		query = $bindable(''),
		focus = true,
		onclose,
		children
	}: {
		/** The hint text, also the field's name for screen readers. */
		hint: string;
		/** The typed text. */
		query?: string;
		/** Whether the field takes the cursor on open. */
		focus?: boolean;
		/** Closes search, as Back does. */
		onclose: () => void;
		/** The results for `query`. */
		children: Snippet;
	} = $props();

	let box = $state<HTMLDivElement>();
	let input = $state<HTMLInputElement>();

	onMount(() => {
		const opener = document.activeElement;
		if (focus) input?.focus();
		else box?.focus();
		return () => {
			// Once the page under search is no longer inert.
			setTimeout(() => {
				if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
			});
		};
	});

	function keydown(event: KeyboardEvent) {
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
	role="dialog"
	aria-modal="true"
	aria-label={hint}
	tabindex="-1"
	bind:this={box}
	onkeydown={keydown}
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
		animation: fade 0.2s cubic-bezier(0.2, 0, 0, 1);
	}
	.bar {
		flex: none;
		display: flex;
		align-items: center;
		height: 56px;
		margin: 8px 12px;
		padding: 0 4px;
		border-radius: 28px;
		background: var(--raised);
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
		padding: 0 4px;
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
	.bar:has(input:focus-visible) {
		outline: 2px solid var(--accent);
	}
	input::-webkit-search-cancel-button {
		appearance: none;
	}
	.results {
		flex: 1;
		overflow-y: auto;
		padding: 8px 20px calc(32px + var(--safe-bottom));
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.view {
			animation-duration: 0.1s;
		}
	}
</style>
