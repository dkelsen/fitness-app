<script lang="ts" module>
	import type { Sheet as SheetName } from '#lib/navigation/navigation.js';

	const returning: { to?: SheetName; field?: number } = {};
</script>

<script lang="ts">
	import { BACK_ICON, CLOSE_ICON } from './icons.js';
	import { onMount, tick, type Snippet } from 'svelte';
	import BasicDialog from './BasicDialog.svelte';
	import IconButton from './IconButton.svelte';
	import { giveFocus, keepTabInside, takeFocus } from './focus.js';
	import { exit, guardSecondTap, motionMs } from './motion.js';
	import { watchHeight } from './watch-height.js';
	import {
		closeSheet,
		closeSheetsFrom,
		isPassingPages,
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
		subtitle,
		back: step,
		save = 'Save',
		dirty,
		keep,
		onsave,
		from,
		children
	}: {
		name: Sheet;
		title: string;
		subtitle?: string;
		back?: { label: string; go: () => void };
		save?: string;
		dirty: () => boolean;
		keep: () => void;
		onsave: () => void;
		from?: DOMRect;
		children: Snippet;
	} = $props();

	// svelte-ignore state_referenced_locally
	const back = returning.to === name;
	const field = back ? returning.field : undefined;
	returning.to = undefined;
	returning.field = undefined;
	// svelte-ignore state_referenced_locally
	const grows = !!from && !back;

	let discarded = false;
	let lastField = -1;

	let box = $state<HTMLDivElement>();
	let heading = $state<HTMLHeadingElement>();
	let cut = $state(false);
	let scrolled = $state(false);

	$effect(() => {
		if (!heading) return;
		const element = heading;
		void title;
		return watchHeight(element, () => (cut = element.scrollHeight > element.clientHeight + 1));
	});

	onMount(() => {
		const unguard = guardSecondTap();
		const path = entryUrl().pathname;
		const giveBack = takeFocus(box, { first: true });
		const kept = field === undefined ? undefined : fieldsIn(box)[field];
		if (kept) giveFocus(kept);
		if (grows && from && box) grow(box, from);
		return () => {
			unguard();
			const focused = lastField;
			giveBack();
			if (discarded || !dirty()) return;
			void tick().then(() => {
				if (isPassingPages() || entryUrl().pathname !== path || isSheetOpen(name)) return;
				keep();
				returning.to = name;
				returning.field = focused >= 0 ? focused : undefined;
				return reopenWithConfirm(name, 'discard');
			});
		};
	});

	function fieldsIn(element: HTMLElement | undefined): HTMLElement[] {
		return [...(element?.querySelectorAll<HTMLElement>('input, textarea') ?? [])];
	}

	function grow(element: HTMLElement, origin: DOMRect) {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const size = element.getBoundingClientRect();
		const top = origin.top - size.top;
		const left = origin.left - size.left;
		const bottom = size.bottom - origin.bottom;
		const right = size.right - origin.right;
		const duration = motionMs('--motion-full-screen-enter-duration');
		element.animate(
			[
				{ clipPath: `inset(${top}px ${right}px ${bottom}px ${left}px round 16px)` },
				{ clipPath: 'inset(0px 0px 0px 0px round 0px)' }
			],
			{
				duration,
				easing: getComputedStyle(element).getPropertyValue('--motion-full-screen-enter')
			}
		);
		for (const part of element.children) {
			part.animate([{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], {
				duration,
				easing: 'linear'
			});
		}
	}

	async function close() {
		if (dirty()) {
			void openSheet('discard');
			return;
		}
		await closeSheetsFrom(name);
	}

	function keydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			if (step) step.go();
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
	class:back
	out:exit={{
		style: (shown: number) => `transform: translateY(${(1 - shown) * 100}%)`,
		skip: () => !discarded && dirty(),
		guard: true
	}}
	role="dialog"
	aria-modal="true"
	aria-labelledby="{name}-title"
	tabindex="-1"
	bind:this={box}
	onkeydown={keydown}
	onfocusin={(event) => (lastField = fieldsIn(box).indexOf(event.target as HTMLElement))}
>
	<header class:scrolled>
		{#if step}
			<IconButton label={step.label} icon={BACK_ICON} onclick={step.go} />
		{:else}
			<IconButton label="Close" icon={CLOSE_ICON} onclick={() => void close()} />
		{/if}
		<div class="title">
			<h2 id="{name}-title" bind:this={heading}>{title}</h2>
			{#if subtitle}<p class="label subtitle">{subtitle}</p>{/if}
		</div>
		<button class="save" onclick={onsave}>{save}</button>
	</header>
	<div class="body" onscroll={(event) => (scrolled = event.currentTarget.scrollTop > 0)}>
		{#if cut}<p class="full-title" aria-hidden="true">{title}</p>{/if}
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
		animation: up var(--motion-full-screen-enter-duration) var(--motion-full-screen-enter);
	}
	.grows,
	.back {
		animation: none;
	}
	header {
		flex: none;
		display: flex;
		align-items: center;
		gap: 4px;
		min-height: 64px;
		padding: calc(8px + var(--safe-top)) 8px 8px 4px;
		border-bottom: 1px solid var(--line);
		transition:
			background-color var(--motion-effects-fast-duration) var(--motion-effects-fast),
			border-color var(--motion-effects-fast-duration) var(--motion-effects-fast);
	}
	header.scrolled {
		border-bottom-color: var(--surface-container);
		background: var(--surface-container);
	}
	.title {
		flex: 1;
		min-width: 0;
	}
	h2 {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		margin: 0;
		overflow: hidden;
		overflow-wrap: anywhere;
		font-size: 20px;
		font-weight: 700;
		line-height: 26px;
	}
	.full-title {
		margin: 0 0 20px;
		overflow-wrap: anywhere;
		font-size: 20px;
		font-weight: 700;
		line-height: 26px;
	}
	.subtitle {
		margin: 2px 0 0;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	button {
		min-width: 48px;
		min-height: 48px;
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
		padding: var(--dialog-body-top) var(--page-margin) calc(32px + var(--safe-bottom));
	}
	@keyframes up {
		from {
			transform: translateY(100%);
		}
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		header {
			transition: none;
		}
		.dialog {
			animation: fade var(--motion-reduced-duration) linear;
		}
		.dialog.back {
			animation: none;
		}
	}
</style>
