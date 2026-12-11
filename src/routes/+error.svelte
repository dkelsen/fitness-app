<!--
	Shown in the app's layout when a page is missing (404) or fails to load. Go to Home
	follows the back rules, as picking Home in the menu does.
-->
<script lang="ts">
	import { page } from '$app/state';
	import WideButton from '#lib/components/settings/WideButton.svelte';
	import { goToSection } from '#lib/navigation/navigation.js';

	const notFound = $derived(page.status === 404);
</script>

<main>
	<h1 class="title">{notFound ? 'Nothing here' : 'Something went wrong'}</h1>
	<p>{notFound ? "This page doesn't exist." : 'Try again in a moment.'}</p>
	<WideButton variant="primary" onclick={() => void goToSection('home')}>Go to Home</WideButton>
</main>

<style>
	main {
		padding: 24px 20px 20px;
	}
	p {
		color: var(--muted);
		margin: 8px 0 12px;
	}
</style>
