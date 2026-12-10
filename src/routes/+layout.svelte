<script lang="ts">
	import '#lib/styles/global.css';
	import favicon from '#lib/assets/favicon.svg';
	import BottomBar from '#lib/components/BottomBar.svelte';
	import MenuSheet from '#lib/components/MenuSheet.svelte';
	import { openSheetName } from '#lib/navigation/navigation.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<title>FitAlly</title>
	<link rel="icon" href={favicon} />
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
	.app {
		display: flex;
		flex-direction: column;
		height: 100dvh;
	}
	.scroll {
		flex: 1;
		overflow-y: auto;
	}
</style>
