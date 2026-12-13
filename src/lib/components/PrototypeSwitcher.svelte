<!-- PROTOTYPE, throwaway. Floating variant switcher: ← / → cycle ?variant=. Dev builds only. -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	let { variants, current }: { variants: { key: string; name: string }[]; current: string } =
		$props();

	const index = $derived(
		Math.max(
			0,
			variants.findIndex((v) => v.key === current)
		)
	);

	function go(step: number) {
		const next = variants[(index + step + variants.length) % variants.length];
		const url = new URL(page.url.href);
		url.searchParams.set('variant', next.key);
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- prototype
		void goto(url.pathname + url.search, { replaceState: true });
	}

	function onkey(e: KeyboardEvent) {
		const t = e.target as HTMLElement;
		if (t.closest('input, textarea, [contenteditable]')) return;
		if (e.key === 'ArrowLeft') go(-1);
		if (e.key === 'ArrowRight') go(1);
	}
</script>

<svelte:window onkeydown={onkey} />

{#if import.meta.env.DEV}
	<div class="switcher">
		<button onclick={() => go(-1)} aria-label="Previous variant">‹</button>
		<span>{variants[index].key} · {variants[index].name}</span>
		<button onclick={() => go(1)} aria-label="Next variant">›</button>
	</div>
{/if}

<style>
	.switcher {
		position: fixed;
		top: 10px;
		left: 50%;
		transform: translateX(-50%);
		z-index: 50;
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 4px;
		background: #fff;
		color: #000;
		border-radius: 999px;
		box-shadow: 0 4px 16px #0008;
		font:
			600 12px system-ui,
			sans-serif;
		white-space: nowrap;
	}
	button {
		width: 28px;
		height: 28px;
		border-radius: 50%;
		background: #000;
		color: #fff;
		font-size: 16px;
	}
	span {
		padding: 0 6px;
	}
</style>
