<script lang="ts">
	import type { Snippet } from 'svelte';
	import { giveFocus } from './focus.js';
	import { motionMs } from './motion.js';

	let {
		label,
		tabs,
		selected = $bindable(),
		end,
		sticky = false,
		children
	}: {
		label: string;
		tabs: { id: string; label: string }[];
		selected: string;
		end?: Snippet;
		sticky?: boolean;
		children: Snippet;
	} = $props();

	const id = $props.id();
	let list = $state<HTMLElement>();

	const tabId = (tab: string) => `${id}-tab-${tab}`;

	function keydown(event: KeyboardEvent) {
		const by = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
		if (!by) return;
		event.preventDefault();
		const at = tabs.findIndex((tab) => tab.id === selected);
		selected = tabs[(at + by + tabs.length) % tabs.length].id;
		const chosen = document.getElementById(tabId(selected));
		if (chosen) giveFocus(chosen);
	}

	$effect(() => {
		if (!list) return;
		document
			.getElementById(tabId(selected))
			?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
	});

	let row = $state<HTMLElement>();
	let stuck = $state(false);
	let overflowing = $state(false);

	$effect(() => {
		if (!sticky || !row) return;
		const scroller = document.getElementById('page-scroll');
		const element = row;
		const check = () => {
			const top = parseFloat(getComputedStyle(element).top) || 0;
			const offset = scroller?.getBoundingClientRect().top ?? 0;
			stuck =
				(scroller?.scrollTop ?? 0) > 0 && element.getBoundingClientRect().top <= offset + top + 0.5;
		};
		check();
		scroller?.addEventListener('scroll', check, { passive: true });
		return () => scroller?.removeEventListener('scroll', check);
	});

	$effect(() => {
		if (!list) return;
		const element = list;
		void tabs.length;
		const check = () => (overflowing = element.scrollWidth > element.clientWidth + 1);
		check();
		const observer = new ResizeObserver(check);
		observer.observe(element);
		return () => observer.disconnect();
	});

	let panel = $state<HTMLElement>();
	let shown: string | undefined;
	let leaving: HTMLElement | undefined;

	const scrolls: Record<string, number> = {};
	let restoring: string | undefined;
	const RESTORE_MS = 1000;

	$effect.pre(() => {
		const next = selected;
		if (!panel || !shown || shown === next) return;
		leaving = panel.cloneNode(true) as HTMLElement;
	});

	$effect(() => {
		const scroller = document.getElementById('page-scroll');
		if (!scroller) return;
		const element = scroller;
		const save = () => {
			if (shown && shown !== restoring) scrolls[shown] = element.scrollTop;
		};
		save();
		element.addEventListener('scroll', save, { passive: true });
		return () => element.removeEventListener('scroll', save);
	});

	$effect(() => {
		const before = shown;
		shown = selected;
		if (!before || before === selected) return;
		slide(before, selected);
		restoreScroll(selected);
	});

	function restoreScroll(tab: string) {
		const scroller = document.getElementById('page-scroll');
		const target = scrolls[tab] as number | undefined;
		if (!scroller || !panel || target === undefined) return;
		const element = scroller;
		restoring = tab;
		const stop = () => {
			if (restoring === tab) restoring = undefined;
			if (shown === tab) scrolls[tab] = element.scrollTop;
			observer.disconnect();
			clearTimeout(timer);
			element.removeEventListener('pointerdown', stop);
			element.removeEventListener('wheel', stop);
		};
		const apply = () => {
			if (shown !== tab) return stop();
			element.scrollTop = target;
			if (Math.abs(element.scrollTop - target) < 1) stop();
		};
		const observer = new ResizeObserver(apply);
		observer.observe(panel);
		const timer = setTimeout(stop, RESTORE_MS);
		element.addEventListener('pointerdown', stop, { passive: true });
		element.addEventListener('wheel', stop, { passive: true });
		apply();
	}

	function fade() {
		panel?.animate([{ opacity: 0 }, { opacity: 1 }], {
			duration: motionMs('--motion-reduced-duration'),
			easing: 'linear'
		});
	}

	let ghost = $state<HTMLElement>();
	let sliding = $state(false);

	function slideOut(way: number, timing: KeyframeAnimationOptions) {
		const old = leaving;
		leaving = undefined;
		if (!old || !ghost) return;
		const box = ghost;
		for (const element of [old, ...old.querySelectorAll('[id]')]) element.removeAttribute('id');
		old.removeAttribute('role');
		old.removeAttribute('aria-labelledby');
		sliding = true;
		box.replaceChildren(old);
		const motion = box.animate(
			[{ transform: 'none' }, { transform: `translateX(${-way * 100}%)` }],
			timing
		);
		const done = () => {
			box.replaceChildren();
			sliding = false;
		};
		motion.finished.then(done, done);
	}

	function slide(from: string, to: string) {
		const old = document.getElementById(tabId(from));
		const now = document.getElementById(tabId(to));
		if (!old || !now) return;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			leaving = undefined;
			return fade();
		}
		const timing = {
			duration: motionMs('--motion-spatial-default'),
			easing: getComputedStyle(now).getPropertyValue('--motion-spatial')
		};
		const was = old.getBoundingClientRect();
		const is = now.getBoundingClientRect();
		const scale = (was.width - 32) / Math.max(is.width - 32, 1);
		now.animate(
			[
				{ transform: `translateX(${was.left - is.left}px) scaleX(${scale})` },
				{ transform: 'none' }
			],
			{ ...timing, pseudoElement: '::after' }
		);
		const way = is.left > was.left ? 1 : -1;
		slideOut(way, timing);
		panel?.animate([{ transform: `translateX(${way * 100}%)` }, { transform: 'none' }], timing);
	}
</script>

<div class="row" class:sticky class:stuck data-sticky={sticky || undefined} bind:this={row}>
	<div class="tabs" class:overflowing role="tablist" aria-label={label} bind:this={list}>
		{#each tabs as tab (tab.id)}
			<button
				id={tabId(tab.id)}
				role="tab"
				class="state-layer"
				aria-selected={tab.id === selected}
				aria-controls="{id}-panel"
				tabindex={tab.id === selected ? 0 : -1}
				onclick={() => (selected = tab.id)}
				onkeydown={keydown}
			>
				{tab.label}
			</button>
		{/each}
	</div>
	{@render end?.()}
</div>
<div class="panels" class:sliding>
	<div class="ghost" aria-hidden="true" inert bind:this={ghost}></div>
	<div id="{id}-panel" role="tabpanel" aria-labelledby={tabId(selected)} bind:this={panel}>
		{@render children()}
	</div>
</div>

<style>
	.row {
		display: flex;
		align-items: center;
		padding-right: calc(var(--page-margin) - 12px);
		gap: 8px;
		border-bottom: 1px solid var(--line);
		background: var(--bg);
		transition: background-color var(--motion-effects-fast-duration) var(--motion-effects-fast);
	}
	.row.stuck {
		background: var(--surface-container);
	}
	.sticky {
		position: sticky;
		top: calc(var(--top-bar-height) + var(--safe-top));
		z-index: 2;
	}
	.tabs {
		flex: 1;
		min-width: 0;
		display: flex;
		padding-left: calc(var(--page-margin) - 16px);
		scroll-padding-inline: calc(var(--page-margin) - 16px);
		overflow-x: auto;
		scrollbar-width: none;
	}
	.tabs.overflowing {
		mask-image: linear-gradient(to right, var(--ink) calc(100% - 24px), transparent);
	}
	.panels {
		position: relative;
	}
	.panels.sliding {
		overflow-x: clip;
	}
	.ghost {
		position: absolute;
		inset: 0 0 auto;
		pointer-events: none;
	}
	[role='tab'] {
		flex: none;
		position: relative;
		min-width: 48px;
		height: 48px;
		padding: 0 16px;
		font-size: 14px;
		font-weight: 500;
		max-width: 240px;
		overflow: hidden;
		text-overflow: ellipsis;
		color: var(--muted);
		white-space: nowrap;
	}
	.sticky [role='tab'] {
		scroll-margin-top: -100vh;
	}
	[role='tab'][aria-selected='true'] {
		color: var(--accent);
	}
	[role='tab'][aria-selected='true']::after {
		content: '';
		position: absolute;
		left: 16px;
		right: 16px;
		bottom: 0;
		height: 3px;
		transform-origin: left;
		border-radius: 3px 3px 0 0;
		background: var(--accent);
	}
	[role='tab']:focus-visible {
		outline-offset: -2px;
	}
</style>
