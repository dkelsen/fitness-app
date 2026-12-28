<script lang="ts">
	import '#lib/styles/global.css';
	import './lifting/prototype/tap.js';
	import './lifting/prototype/marks.css';
	import favicon from '#lib/assets/favicon.svg';
	import { version } from '#lib/version.js';
	import AppShell from '#lib/components/AppShell.svelte';
	import { climbToOpenedPage } from '#lib/navigation/navigation.js';
	import { transitionPage } from '#lib/navigation/transition.js';
	import { deviceStore, keepDeviceData, refreshAuthSessionAndSync } from '#lib/device-store.js';
	import { onMount } from 'svelte';
	import { onNavigate } from '$app/navigation';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	let climbing = true;
	onNavigate((navigation) => (climbing ? undefined : transitionPage(navigation)));

	onMount(() => {
		void deviceStore();
		void keepDeviceData();
		void refreshAuthSessionAndSync();
		void climbToOpenedPage().finally(() => (climbing = false));
	});
</script>

<svelte:head>
	<title>FitAlly</title>
	<link rel="icon" href={favicon} />
	<meta name="version" content={version} />
</svelte:head>

<AppShell>
	{@render children()}
</AppShell>
