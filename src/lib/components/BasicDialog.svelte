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
	import { keepTabInside, takeFocus } from './focus.js';

	let {
		headline,
		text,
		body,
		children
	}: {
		/** A clear question that names the thing, such as "Discard changes?". */
		headline?: string;
		text?: string;
		/** A field under the text, for a dialog that takes one input (rename-single-field.md). */
		body?: Snippet;
		children: Snippet;
	} = $props();

	const id = `dialog-${Math.random().toString(36).slice(2)}`;
	let box = $state<HTMLDivElement>();

	// touch-targets-and-accessibility.md rule 9.
	onMount(() => takeFocus(box));

	/** Esc closes; Tab and Shift+Tab go round the buttons and never leave the dialog. */
	function keydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			void closeSheet();
		} else if (box) keepTabInside(event, box);
	}
</script>

<button class="scrim" aria-label="Close" tabindex="-1" onclick={() => void closeSheet()}></button>
<div
	class="dialog"
	role="alertdialog"
	aria-modal="true"
	aria-labelledby={headline ? `${id}-headline` : undefined}
	aria-label={headline ? undefined : text}
	aria-describedby={text ? `${id}-text` : undefined}
	tabindex="-1"
	bind:this={box}
	onkeydown={keydown}
>
	{#if headline}<h2 id="{id}-headline">{headline}</h2>{/if}
	{#if text}<p id="{id}-text">{text}</p>{/if}
	{@render body?.()}
	<div class="actions">
		{@render children()}
	</div>
</div>

<style>
	.scrim {
		position: fixed;
		inset: 0;
		background: #000a;
		animation: fade var(--motion-reduced-duration) linear;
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
		/* Expands down along one axis, no scale (motion-and-transitions.md rule 5). */
		animation: expand var(--motion-effects-duration) var(--motion-effects);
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
	@keyframes expand {
		from {
			clip-path: inset(0 0 100% 0);
		}
		to {
			clip-path: inset(0 0 0 0);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.dialog {
			animation: fade var(--motion-reduced-duration) linear;
		}
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
</style>
