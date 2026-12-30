<script lang="ts">
	import { page } from '$app/state';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import WideButton from '#lib/components/settings/WideButton.svelte';
	import { goToPage } from '#lib/navigation/navigation.js';
	import { reload } from '#lib/navigation/browser-history.js';

	const notFound = $derived(page.status === 404);
</script>

<Scaffold title={notFound ? 'Nothing here' : 'Something went wrong'} variant="medium">
	<p>{notFound ? "This page doesn't exist." : "This page couldn't load."}</p>
	{#if notFound}
		<WideButton variant="primary" onclick={() => void goToPage('home')}>Go to Home</WideButton>
	{:else}
		<WideButton variant="primary" onclick={reload}>Try again</WideButton>
		<WideButton variant="outlined" onclick={() => void goToPage('home')}>Go to Home</WideButton>
	{/if}
</Scaffold>

<style>
	p {
		color: var(--muted);
		margin: 0 0 12px;
	}
</style>
