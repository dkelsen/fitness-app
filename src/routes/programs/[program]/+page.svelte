<!--
	PROTOTYPE (issue #12), throwaway: one Program, in the Program builder.
-->
<script lang="ts">
	import { page } from '$app/state';
	import PrototypeSwitcher from '#lib/components/PrototypeSwitcher.svelte';
	import { program, VARIANT_NAMES, VARIANTS } from '../prototype/data.svelte.js';
	import ProgramBuilder from '../prototype/ProgramBuilder.svelte';

	const prog = $derived(program(page.params.program));
</script>

{#if prog}
	<ProgramBuilder {prog} />
{:else}
	<main style="padding: 24px 20px">No such Program (a reload resets the prototype).</main>
{/if}

<PrototypeSwitcher variants={VARIANTS} names={VARIANT_NAMES} />
