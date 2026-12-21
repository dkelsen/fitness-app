<script lang="ts" module>
	import type { Sheet as SheetName } from '#lib/navigation/navigation.js';

	let returning: SheetName | undefined;
</script>

<script lang="ts">
	import { onMount, tick, type Snippet } from 'svelte';
	import BasicDialog from './BasicDialog.svelte';
	import { keepTabInside, takeFocus } from './focus.js';
	import { motionMs } from './motion.js';
	import {
		closeSheet,
		closeSheetsFrom,
		isSheetOpen,
		openSheet,
		openSheetName,
		reopenWithConfirm,
		type Sheet
	} from '#lib/navigation/navigation.js';
	import { entryUrl } from '#lib/navigation/browser-history.js';

	let {
		name,
		title,
		save = 'Save',
		dirty,
		keep,
		onsave,
		from,
		children
	}: {
		name: Sheet;
		title: string;
		save?: string;
		dirty: () => boolean;
		keep: () => void;
		onsave: () => void;
		from?: DOMRect;
		children: Snippet;
	} = $props();

	// svelte-ignore state_referenced_locally
	const back = returning === name;
	returning = undefined;
	// svelte-ignore state_referenced_locally
	const grows = !!from && !back;

	let discarded = false;

	let box = $state<HTMLDivElement>();
	let leaving = $state(false);

	onMount(() => {
		const path = entryUrl().pathname;
		const giveBack = takeFocus(box, { first: true });
		if (grows && from && box) grow(box, from);
		return () => {
			giveBack();
			if (discarded || !dirty()) return;
			void tick().then(() => {
				if (entryUrl().pathname !== path || isSheetOpen(name)) return;
				keep();
				returning = name;
				return reopenWithConfirm(name, 'discard');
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
		element.animate(
			[
				{ clipPath: `inset(${top}px ${right}px ${bottom}px ${left}px round 16px)` },
				{ clipPath: 'inset(0px 0px 0px 0px round 0px)' }
			],
			{
				duration: motionMs('--motion-spatial-slow'),
				easing: getComputedStyle(element).getPropertyValue('--motion-spatial')
			}
		);
	}

	async function close() {
		if (dirty()) {
			void openSheet('discard');
			return;
		}
		if (leaving) return;
		leaving = true;
		await new Promise((resolve) => setTimeout(resolve, motionMs('--motion-exit-duration')));
		await closeSheetsFrom(name);
	}

	function keydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			void close();
		} else if (box) keepTabInside(event, box);
	}

	function discard() {
		discarded = true;
		void closeSheetsFrom(name);
	}
</script>

<div
	class="dialog"
	class:grows
	class:back
	class:leaving
	role="dialog"
	aria-modal="true"
	aria-labelledby="{name}-title"
	tabindex="-1"
	bind:this={box}
	onkeydown={keydown}
>
	<header>
		<button class="icon" aria-label="Close" onclick={() => void close()}>✕</button>
		<h2 id="{name}-title">{title}</h2>
		<button class="save" onclick={onsave}>{save}</button>
	</header>
	<div class="body">
		{@render children()}
	</div>
</div>

{#if openSheetName() === 'discard'}
	<BasicDialog headline="Discard changes?" text="What you changed here will not be saved.">
		<button class="btn" onclick={() => void closeSheet()}>Keep editing</button>
		<button class="btn danger" onclick={discard}>Discard</button>
	</BasicDialog>
{/if}

<style>
	.dialog {
		position: fixed;
		inset: 0;
		z-index: 8;
		display: flex;
		flex-direction: column;
		background: var(--bg);
		animation: up var(--motion-spatial-slow) var(--motion-spatial);
	}
	.grows,
	.back {
		animation: none;
	}
	.dialog.leaving {
		animation: down var(--motion-exit-duration) var(--motion-exit) both;
	}
	header {
		flex: none;
		display: flex;
		align-items: center;
		gap: 4px;
		min-height: 64px;
		padding: calc(8px + var(--safe-top)) 8px 8px 4px;
		border-bottom: 1px solid var(--line);
	}
	h2 {
		flex: 1;
		margin: 0;
		font-size: 20px;
		font-weight: 700;
	}
	button {
		min-width: 48px;
		min-height: 48px;
	}
	.icon {
		font-size: 20px;
	}
	.save {
		padding: 0 16px;
		border-radius: var(--radius);
		color: var(--accent);
		font-weight: 700;
	}
	.body {
		flex: 1;
		overflow-y: auto;
		padding: 20px var(--page-margin) calc(32px + var(--safe-bottom));
	}
	@keyframes up {
		from {
			transform: translateY(100%);
		}
	}
	@keyframes down {
		to {
			transform: translateY(100%);
		}
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
	@keyframes fade-out {
		to {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.dialog {
			animation: fade var(--motion-reduced-duration) linear;
		}
		.dialog.leaving {
			animation: fade-out var(--motion-reduced-duration) linear both;
		}
	}
</style>
