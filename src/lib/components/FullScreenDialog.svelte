<!--
	A full-screen dialog for a create or edit form: ✕ at the top left, the title (with an
	optional subtitle), and the save verb at the top right. Focus moves into it and Tab stays
	inside; Esc acts as ✕. Save is never disabled: the form shows its errors on Save.
	Open it with openSheet(name) and render it while isSheetOpen(name), so a sheet can open
	on top of it. With unsaved changes, ✕ and Back ask "Discard changes?" first. Back
	removes the dialog before it can ask, so the dialog calls `keep` to keep the form's
	values, then opens again with the question on top.
	Opened from a FAB, pass the FAB's box as `from`: the dialog grows out of it (a container
	transform) instead of sliding up.
	In a step inside the dialog, pass `back`: ← takes the place of ✕ (still the only
	navigation in the app bar) and goes back one step, as Esc does.
-->
<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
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

	let {
		name,
		title,
		subtitle,
		save = 'Save',
		dirty,
		keep,
		onsave,
		from,
		back,
		children
	}: {
		/** The sheet name it opens with. */
		name: Sheet;
		title: string;
		/** A short line under the title: what the form is about. */
		subtitle?: string;
		/** The verb at the top right. */
		save?: string;
		/** Whether the form has changes that are not saved. */
		dirty: () => boolean;
		/** Keeps the form's values for when the dialog opens again after Back. */
		keep: () => void;
		onsave: () => void;
		/** The box of the element it grows out of, such as a FAB. */
		from?: DOMRect;
		/** In a step inside the dialog: ← replaces ✕ and goes back one step. */
		back?: { label: string; go: () => void };
		children: Snippet;
	} = $props();

	// Fixed at mount: a later change must not start the slide.
	// svelte-ignore state_referenced_locally
	const grows = !!from;

	/** Set once the Owner chose Discard, so closing asks nothing more. */
	let discarded = false;

	let box = $state<HTMLDivElement>();
	/** Set while the dialog slides out after ✕. */
	let leaving = $state(false);

	onMount(() => {
		const path = location.pathname;
		const giveBack = takeFocus(box);
		if (from && box) grow(box, from);
		return () => {
			giveBack();
			if (discarded || !dirty()) return;
			// Once the page has its new state: only Back on this page asks.
			setTimeout(() => {
				if (location.pathname !== path || isSheetOpen(name)) return;
				keep();
				void reopenWithConfirm(name, 'discard');
			});
		};
	});

	/** The container transform: the dialog's shape grows from `from` to the full screen. */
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

	/** ✕: asks first when there are changes; else slides the dialog out, then closes it. */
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

	/** Esc acts as ✕; Tab stays inside the dialog. */
	function keydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			if (back) back.go();
			else void close();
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
	class:leaving
	role="dialog"
	aria-modal="true"
	aria-labelledby="{name}-title"
	tabindex="-1"
	bind:this={box}
	onkeydown={keydown}
>
	<header>
		{#if back}
			<button class="icon" aria-label={back.label} onclick={back.go}>
				<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
					<path d="M20 12H4M10 6l-6 6 6 6" />
				</svg>
			</button>
		{:else}
			<button class="icon" aria-label="Close" onclick={() => void close()}>✕</button>
		{/if}
		<div class="title">
			<h2 id="{name}-title">{title}</h2>
			{#if subtitle}<p class="label subtitle">{subtitle}</p>{/if}
		</div>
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
		/* M3: the dialog fills the screen, so it slides on the slow spatial spring (750ms). */
		animation: up var(--motion-spatial-slow) var(--motion-spatial);
	}
	.grows {
		animation: none;
	}
	/* It leaves faster than it came, speeding up (M3 emphasized accelerate). */
	.dialog.leaving {
		animation: down var(--motion-exit-duration) var(--motion-exit) both;
	}
	header {
		flex: none;
		display: flex;
		align-items: center;
		gap: 4px;
		min-height: 64px;
		/* Clear of the notch (the top safe area). */
		padding: calc(8px + var(--safe-top)) 8px 8px 4px;
		border-bottom: 1px solid var(--line);
	}
	.title {
		flex: 1;
		min-width: 0;
	}
	h2 {
		margin: 0;
		font-size: 20px;
		font-weight: 700;
	}
	.subtitle {
		margin: 2px 0 0;
	}
	button {
		min-width: 48px;
		min-height: 48px;
	}
	.icon {
		font-size: 20px;
	}
	.icon svg {
		display: block;
		margin: auto;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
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
	/* Reduced motion: a short fade, no slide (motion-and-transitions.md rule 7). */
	@media (prefers-reduced-motion: reduce) {
		.dialog {
			animation: fade var(--motion-reduced-duration) linear;
		}
		.grows {
			animation: none;
		}
		.dialog.leaving {
			animation: fade-out var(--motion-reduced-duration) linear both;
		}
	}
</style>
