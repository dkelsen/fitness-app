<script lang="ts">
	import type { Snippet } from 'svelte';

	const props: {
		label: string;
		tabs: { id: string; label: string }[];
		selected: string;
		end?: Snippet;
		children: Snippet;
	} = $props();
	void props;
</script>
