<!--
	PROTOTYPE switcher: a floating pill that cycles ?variant= through the given keys.
	← and → keys cycle too (not while typing). Only in dev builds.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	let { variants, names = {} }: { variants: readonly string[]; names?: Record<string, string> } =
		$props();

	const current = $derived(
		variants.includes(page.url.searchParams.get('variant') ?? '')
			? (page.url.searchParams.get('variant') as string)
			: variants[0]
	);

	function go(step: number) {
		const i = (variants.indexOf(current) + step + variants.length) % variants.length;
		const url = new URL(page.url.href);
		url.searchParams.set('variant', variants[i]);
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- same page, new param
		void goto(url.pathname + url.search, {
			replaceState: true,
			state: page.state
		});
	}

	function onkeydown(e: KeyboardEvent) {
		const t = e.target as HTMLElement;
		if (t.closest('input, textarea, [contenteditable]')) return;
		if (e.key === 'ArrowLeft') go(-1);
		if (e.key === 'ArrowRight') go(1);
	}
</script>

<svelte:window {onkeydown} />

{#if import.meta.env.DEV}
	<div class="switcher" role="group" aria-label="Prototype variant">
		<button onclick={() => go(-1)} aria-label="Previous variant">‹</button>
		<span>{current}{names[current] ? ` · ${names[current]}` : ''}</span>
		<button onclick={() => go(1)} aria-label="Next variant">›</button>
	</div>
{/if}

<style>
	.switcher {
		position: fixed;
		top: 8px;
		left: 50%;
		transform: translateX(-50%);
		z-index: 50;
		display: flex;
		align-items: center;
		gap: 4px;
		padding: 4px;
		border-radius: 999px;
		background: #fff;
		color: #111;
		font:
			12px/1 system-ui,
			sans-serif;
		box-shadow: 0 4px 16px #0008;
		white-space: nowrap;
	}
	span {
		padding: 0 6px;
	}
	button {
		width: 28px;
		height: 28px;
		border-radius: 999px;
		background: #eee;
		color: #111;
		font-size: 18px;
		line-height: 1;
	}
</style>
