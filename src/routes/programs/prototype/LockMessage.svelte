<!--
	PROTOTYPE (issue #12): the message sheet that explains why an action is blocked while
	a Cycle runs. Text comes from `message` in data.svelte.ts.
-->
<script lang="ts">
	import MessageSheet from '#lib/components/MessageSheet.svelte';
	import { closeSheet, openSheetName } from '#lib/navigation/navigation.js';
	import { message } from './data.svelte.js';
</script>

{#if openSheetName() === 'proto-msg'}
	<MessageSheet title={message.title} text={message.text}>
		<button class="btn" onclick={() => closeSheet()}>OK</button>
	</MessageSheet>
{/if}

<style>
	.btn {
		padding: 12px 20px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
	}
</style>
