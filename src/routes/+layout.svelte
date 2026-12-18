<script lang="ts">
	import '#lib/styles/global.css';
	import favicon from '#lib/assets/favicon.svg';
	import { version } from '#lib/version.js';
	import AppShell from '#lib/components/AppShell.svelte';
	import { climbToOpenedPage } from '#lib/navigation/navigation.js';
	import { transitionPage } from '#lib/navigation/transition.js';
	import {
		deviceExercises,
		deviceStore,
		keepDeviceData,
		refreshAuthSessionAndSync
	} from '#lib/device-store.js';
	import { onMount } from 'svelte';
	import { onNavigate } from '$app/navigation';
	import { dev } from '$app/env';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// Each page change moves as M3 says: a fade through between destinations, a slide
	// deeper or back (transition.ts). Opening the app at a sub-page climbs to it from Home
	// (navigation.ts): the owner did not move, so that climb plays no motion and the page
	// takes taps at once.
	let climbing = true;
	onNavigate((navigation) => (climbing ? undefined : transitionPage(navigation)));

	onMount(() => {
		void deviceStore();
		void keepDeviceData();
		void refreshAuthSessionAndSync();
		void climbToOpenedPage().finally(() => (climbing = false));
		// `vite dev` only (not the end-to-end build): add the dev sample data once per browser.
		// `dev` is fixed at build time, so a production build drops this import.
		if (dev) {
			void Promise.all([import('#lib/dev/sample-data.js'), deviceExercises()]).then(
				([{ autoAddDevSampleData }, library]) => autoAddDevSampleData(library, localStorage)
			);
		}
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
