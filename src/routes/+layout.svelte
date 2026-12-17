<script lang="ts">
	import '#lib/styles/global.css';
	import favicon from '#lib/assets/favicon.svg';
	import { version } from '#lib/version.js';
	import NavBar from '#lib/components/NavBar.svelte';
	import Snackbar from '#lib/components/Snackbar.svelte';
	import { climbToOpenedPage } from '#lib/navigation/navigation.js';
	import { deviceStore, keepDeviceData, refreshAuthSessionAndSync } from '#lib/device-store.js';
	import { onMount } from 'svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	onMount(() => {
		void deviceStore();
		void keepDeviceData();
		void refreshAuthSessionAndSync();
		void climbToOpenedPage();
	});
</script>

<svelte:head>
	<title>FitAlly</title>
	<link rel="icon" href={favicon} />
	<!-- The version this window runs, which can be older than the server's after a deploy. -->
	<meta name="version" content={version} />
</svelte:head>

<div class="app">
	<div class="scroll" id="page-scroll">
		{@render children()}
	</div>
	<Snackbar />
	<NavBar />
</div>

<style>
	.app {
		position: relative;
		display: flex;
		flex-direction: column;
		height: 100dvh;
	}
	.scroll {
		flex: 1;
		overflow-y: auto;
	}
</style>
