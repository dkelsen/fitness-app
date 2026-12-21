<script lang="ts">
	import '#lib/styles/global.css';
	import favicon from '#lib/assets/favicon.svg';
	import { version } from '#lib/version.js';
	import AppShell from '#lib/components/AppShell.svelte';
	import { climbToOpenedPage } from '#lib/navigation/navigation.js';
	import { transitionPage } from '#lib/navigation/transition.js';
	import { deviceStore, keepDeviceData, refreshAuthSessionAndSync } from '#lib/device-store.js';
	import { onMount } from 'svelte';
	import { afterNavigate, onNavigate } from '$app/navigation';
	import { focusAfterBack } from '#lib/components/focus.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	let climbing = true;
	onNavigate((navigation) => (climbing ? undefined : transitionPage(navigation)));
	afterNavigate((navigation) => {
		if (climbing || navigation.type !== 'popstate' || navigation.delta >= 0) return;
		const { from, to } = navigation;
		if (from && to && from.url.pathname !== to.url.pathname) focusAfterBack(from.url.pathname);
	});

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
