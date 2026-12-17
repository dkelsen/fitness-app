<!--
	A basic dialog (dialog-and-full-screen-form.md): a small box in the middle of the screen,
	over a scrim, that asks one thing. An optional headline, a short text, and one or two
	text buttons: the dismiss ("Cancel") first, the confirm last, nearest the right edge.
	Pass the buttons as children; give them class "btn", plus "danger" for a destructive one.
	Open it with openSheet(name) and render it while openSheetName() === name. Back, Esc and
	a tap on the scrim close it. Focus moves into it, Tab stays inside it, and focus goes
	back to what had it when it closes.
-->
<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { closeSheet } from '#lib/navigation/navigation.js';

	let {
		headline,
		text,
		children
	}: {
		/** A clear question that names the thing, such as "Discard changes?". */
		headline?: string;
		text: string;
		children: Snippet;
	} = $props();

	const id = `dialog-${Math.random().toString(36).slice(2)}`;
	let box = $state<HTMLDivElement>();

	// touch-targets-and-accessibility.md rule 9.
	onMount(() => {
		const opener = document.activeElement;
		box?.focus();
		return () => {
			if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
		};
	});

	/** Esc closes; Tab and Shift+Tab go round the buttons and never leave the dialog. */
	function keydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			void closeSheet();
			return;
		}
		if (event.key !== 'Tab' || !box) return;
		const buttons = [...box.querySelectorAll<HTMLElement>('button:not([disabled])')];
		if (!buttons.length) return;
		const first = buttons[0];
		const last = buttons[buttons.length - 1];
		const at = document.activeElement;
		if (event.shiftKey && (at === first || at === box)) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && at === last) {
			event.preventDefault();
			first.focus();
		}
	}
</script>

<button class="scrim" aria-label="Close" tabindex="-1" onclick={() => void closeSheet()}></button>
<div
	class="dialog"
	role="alertdialog"
	aria-modal="true"
	aria-labelledby={headline ? `${id}-headline` : undefined}
	aria-label={headline ? undefined : text}
	aria-describedby="{id}-text"
	tabindex="-1"
	bind:this={box}
	onkeydown={keydown}
>
	{#if headline}<h2 id="{id}-headline">{headline}</h2>{/if}
	<p id="{id}-text">{text}</p>
	<div class="actions">
		{@render children()}
	</div>
</div>

<style>
	.scrim {
		position: fixed;
		inset: 0;
		background: #000a;
		animation: fade 0.15s;
		z-index: 12;
	}
	.dialog {
		position: fixed;
		z-index: 13;
		top: 50%;
		left: 50%;
		transform: translate(-50%, -50%);
		width: calc(100vw - 48px);
		min-width: 280px;
		max-width: 560px;
		max-height: calc(100dvh - 96px);
		overflow-y: auto;
		background: var(--raised);
		border: 1px solid var(--line);
		border-radius: 12px;
		padding: 24px 24px 16px;
		animation: grow 0.15s ease-out;
	}
	.dialog:focus {
		outline: none;
	}
	h2 {
		margin: 0 0 16px;
		font-size: 22px;
		font-weight: 700;
	}
	p {
		margin: 0;
		color: var(--muted);
	}
	.actions {
		display: flex;
		gap: 8px;
		justify-content: flex-end;
		flex-wrap: wrap;
		margin-top: 24px;
	}
	/* M3 text buttons: no border, the label in the accent color. */
	.actions :global(.btn) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 48px;
		min-height: 48px;
		border-radius: var(--radius);
		padding: 0 12px;
		font-size: 14px;
		font-weight: 500;
		color: var(--accent);
		white-space: nowrap;
	}
	.actions :global(.danger) {
		color: var(--danger);
	}
	@keyframes grow {
		from {
			opacity: 0;
			transform: translate(-50%, -50%) scale(0.92);
		}
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
</style>
