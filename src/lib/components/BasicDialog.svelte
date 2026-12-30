<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { closeSheet } from '#lib/navigation/navigation.js';
	import { keepTabInside, takeFocus } from './focus.js';
	import { takeDialogLayer } from './dialog-layers.js';
	import { exit, guardSecondTap } from './motion.js';

	let {
		headline,
		text,
		field,
		children
	}: ({ headline: string; text?: string } | { headline?: string; text: string }) & {
		field?: Snippet;
		children: Snippet;
	} = $props();

	const id = `dialog-${Math.random().toString(36).slice(2)}`;
	let box = $state<HTMLDivElement>();

	const { layer, release } = takeDialogLayer();

	onMount(() => {
		const unguard = guardSecondTap();
		const giveBack = takeFocus(box, { first: true });
		return () => {
			unguard();
			release();
			giveBack();
		};
	});

	function keydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			void closeSheet();
		} else if (box) keepTabInside(event, box);
	}
</script>

<button
	class="scrim"
	aria-label="Close"
	tabindex="-1"
	style:z-index={layer}
	out:exit={{ guard: true }}
	onclick={() => void closeSheet()}
></button>
<div
	class="dialog"
	role="alertdialog"
	aria-modal="true"
	aria-labelledby={headline ? `${id}-headline` : undefined}
	aria-label={headline ? undefined : text}
	aria-describedby={text ? `${id}-text` : undefined}
	tabindex="-1"
	style:z-index={layer + 1}
	bind:this={box}
	out:exit
	onkeydown={keydown}
>
	{#if headline}<h2 id="{id}-headline">{headline}</h2>{/if}
	<div class="content">
		{#if text}<p id="{id}-text">{text}</p>{/if}
		{#if field}<div class="field">{@render field()}</div>{/if}
	</div>
	<div class="actions">
		{@render children()}
	</div>
</div>

<style>
	.scrim {
		position: fixed;
		inset: 0;
		background: var(--scrim);
		animation: fade var(--motion-effects-duration) var(--motion-effects);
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
		display: flex;
		flex-direction: column;
		background: var(--raised);
		border: 1px solid var(--line);
		border-radius: 12px;
		padding: 24px 24px 16px;
		animation: expand var(--motion-spatial-default) var(--motion-spatial);
	}
	.dialog:focus {
		outline: none;
	}
	.content {
		flex: 0 1000 auto;
		min-height: 0;
		display: flex;
		flex-direction: column;
		margin: -4px -24px;
		padding: 4px 24px;
		overflow-y: auto;
	}
	.content:has(p) {
		min-height: calc(1lh + 8px);
	}
	.content:has(.field) {
		min-height: 72px;
	}
	h2 {
		flex: 0 1 auto;
		min-height: 1lh;
		overflow-y: auto;
		margin: 0 0 16px;
		overflow-wrap: anywhere;
		font-size: 22px;
		font-weight: 700;
	}
	p {
		margin: 0;
		min-height: 1lh;
		overflow-y: auto;
		overflow-wrap: anywhere;
		color: var(--muted);
	}
	p + .field {
		margin-top: 16px;
	}
	.field {
		flex: none;
	}
	.actions {
		flex: none;
		display: flex;
		gap: 8px;
		justify-content: flex-end;
		flex-wrap: wrap;
		margin-top: 24px;
	}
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
		text-align: end;
		overflow-wrap: anywhere;
	}
	.actions:not(:has(:global(.danger))) :global(.btn:not(:last-child)) {
		color: var(--muted);
	}
	.actions :global(.danger) {
		color: var(--danger);
	}
	@keyframes expand {
		from {
			mask: linear-gradient(black, black) top / 100% 0 no-repeat;
		}
		to {
			mask: linear-gradient(black, black) top / 100% 100% no-repeat;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.scrim,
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
