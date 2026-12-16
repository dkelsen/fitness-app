<!--
	PROTOTYPE (issue #12), throwaway: one Program. ?variant= picks the design:
	A drills down to a Workout Day page, B edits everything inline on this page,
	C shows Workout Day tabs over an editable plan grid.
-->
<script lang="ts">
	import { page } from '$app/state';
	import PrototypeSwitcher from '#lib/components/PrototypeSwitcher.svelte';
	import { program, variant, VARIANT_NAMES, VARIANTS } from '../prototype/data.svelte.js';
	import ProgramA from '../prototype/ProgramA.svelte';
	import ProgramB from '../prototype/ProgramB.svelte';
	import ProgramC from '../prototype/ProgramC.svelte';

	const prog = $derived(program(page.params.program));
</script>

{#if prog}
	{#if variant() === 'A'}<ProgramA {prog} />{/if}
	{#if variant() === 'B'}<ProgramB {prog} />{/if}
	{#if variant() === 'C'}<ProgramC {prog} />{/if}
{:else}
	<main style="padding: 24px 20px">No such Program (a reload resets the prototype).</main>
{/if}

<PrototypeSwitcher variants={VARIANTS} names={VARIANT_NAMES} />
