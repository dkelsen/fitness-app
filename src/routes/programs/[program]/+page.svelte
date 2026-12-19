<!--
	PROTOTYPE (issue #12), throwaway: one Program, in the Program builder.
-->
<script lang="ts">
	import { page } from '$app/state';
	import Scaffold from '#lib/components/Scaffold.svelte';
	import { program } from '../prototype/data.svelte.js';
	import ProgramBuilder from '../prototype/ProgramBuilder.svelte';

	const prog = $derived(program(page.params.program));
</script>

{#if prog}
	{#key prog.id}
		<ProgramBuilder {prog} />
	{/key}
{:else}
	<Scaffold title="Nothing here" back>
		<p class="lead">No such Program. A reload resets the prototype.</p>
	</Scaffold>
{/if}
