<script lang="ts">
	import type { Component } from 'svelte';
	import AppShell from '#lib/components/AppShell.svelte';

	let { screen: Screen }: { screen: Component } = $props();
</script>

<AppShell>
	<Screen />
</AppShell>
