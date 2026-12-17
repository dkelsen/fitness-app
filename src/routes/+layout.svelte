<script lang="ts">
	import '#lib/styles/global.css';
	import favicon from '#lib/assets/favicon.svg';
	import { version } from '#lib/version.js';
	import AppShell from '#lib/components/AppShell.svelte';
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

<AppShell>
	{@render children()}
</AppShell>
