<script lang="ts">
	import '#lib/styles/global.css';
	import favicon from '#lib/assets/favicon.svg';
	import { version } from '#lib/version.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<title>FitAlly</title>
	<link rel="icon" href={favicon} />
	<!-- The version this window runs, which can be older than the server's after a deploy. -->
	<meta name="version" content={version} />
</svelte:head>

{@render children()}
