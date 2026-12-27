<script lang="ts">
	import { isSheetOpen } from '#lib/navigation/navigation.js';
	import SetEntry from './SetEntry.svelte';
	import { entry } from './set-sheet.svelte.js';
</script>

{#if entry.slot && (!entry.pushed || isSheetOpen('lifting:set'))}
	{#key entry.id}
		<SetEntry slot={entry.slot} index={entry.index} id={entry.id} />
	{/key}
{/if}
