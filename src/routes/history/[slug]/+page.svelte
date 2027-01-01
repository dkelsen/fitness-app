<script lang="ts">
	import { error } from '@sveltejs/kit';
	import { page } from '$app/state';
	import { liftBySlug } from '../prototype/data.js';
	import LiftPage from '../prototype/LiftPage.svelte';

	const lift = $derived(liftBySlug(page.params.slug) ?? error(404));
</script>

{#key lift.slug}
	<LiftPage {lift} />
{/key}
