<script lang="ts">
	import SectionedList from './SectionedList.svelte';
	import { byFirstLetter, type Exercise } from './exercises.js';

	let { exercises, dim = false }: { exercises: readonly Exercise[]; dim?: boolean } = $props();
</script>

<SectionedList sections={byFirstLetter(exercises)} {dim} />
