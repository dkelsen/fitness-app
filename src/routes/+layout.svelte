<script lang="ts">
	import '#lib/styles/global.css';
	import favicon from '#lib/assets/favicon.svg';
	import { version } from '#lib/version.js';
	import BottomBar from '#lib/components/BottomBar.svelte';
	import MenuSheet from '#lib/components/MenuSheet.svelte';
	import { climbToOpenedPage, openSheetName } from '#lib/navigation/navigation.js';
	import { deviceStore, keepDeviceData, refreshAuthSessionAndSync } from '#lib/device-store.js';
	import { trackVisualViewport } from '#lib/viewport.js';
	import { onMount } from 'svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	onMount(() => {
		void deviceStore();
		void keepDeviceData();
		void refreshAuthSessionAndSync();
		void climbToOpenedPage();
		return trackVisualViewport();
	});
</script>

<svelte:head>
	<title>FitAlly</title>
	<link rel="icon" href={favicon} />
	<!-- The version this window runs, which can be older than the server's after a deploy. -->
	<meta name="version" content={version} />
</svelte:head>

<div class="app">
	<div class="scroll">
		{@render children()}
	</div>
	<BottomBar />
</div>

{#if openSheetName() === 'menu'}
	<MenuSheet />
{/if}

<style>
	/* Fixed to the part of the screen you can see: above the keyboard and a bottom toolbar. */
	.app {
		position: fixed;
		inset: 0 0 var(--vv-bottom, 0px);
		display: flex;
		flex-direction: column;
	}
	.scroll {
		flex: 1;
		overflow-y: auto;
		overscroll-behavior: contain;
	}
</style>
