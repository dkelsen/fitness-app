<!--
	Shown in the app's layout when a page is missing (404) or fails to load. Go to Home
	follows the back rules, as picking Home in the menu does. A page that failed (not a 404)
	also offers Try again, which loads it again.
-->
<script lang="ts">
	import { page } from '$app/state';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import WideButton from '#lib/components/settings/WideButton.svelte';
	import { goToPage } from '#lib/navigation/navigation.js';

	const notFound = $derived(page.status === 404);
</script>

<Scaffold title={notFound ? 'Nothing here' : 'Something went wrong'}>
	<p>{notFound ? "This page doesn't exist." : "This page couldn't load."}</p>
	{#if notFound}
		<WideButton variant="primary" onclick={() => void goToPage('home')}>Go to Home</WideButton>
	{:else}
		<WideButton variant="primary" onclick={() => location.reload()}>Try again</WideButton>
		<WideButton variant="outlined" onclick={() => void goToPage('home')}>Go to Home</WideButton>
	{/if}
</Scaffold>

<style>
	p {
		color: var(--muted);
		margin: 0 0 12px;
	}
</style>
