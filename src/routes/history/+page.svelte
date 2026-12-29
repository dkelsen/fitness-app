<script lang="ts">
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import EmptyCard from '#lib/components/EmptyCard.svelte';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { deviceTraining } from '#lib/device-store.js';

	let hasFinished = $state<Readable<boolean | undefined>>();

	onMount(async () => {
		hasFinished = (await deviceTraining()).hasFinished.live();
	});
</script>

<Scaffold title="History">
	{#if $hasFinished}
		<EmptyCard title="Your Lifting Sessions are saved. You can't see them here yet." />
	{:else if $hasFinished === false}
		<EmptyCard title="No Workout Sessions yet" />
	{/if}
</Scaffold>
