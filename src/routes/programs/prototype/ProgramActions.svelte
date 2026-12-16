<!--
	PROTOTYPE (issue #12), shared by every variant: Duplicate, then Delete (never used) or
	Archive (a Cycle has run it). Plus the "locked" message sheet.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import MessageSheet from '#lib/components/MessageSheet.svelte';
	import { closeSheet, openSheet, openSheetName } from '#lib/navigation/navigation.js';
	import { duplicate, locked, message, store, withVariant, type Program } from './data.svelte.js';

	let { prog }: { prog: Program } = $props();

	async function dup() {
		const copy = duplicate(prog);
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- prototype
		await goto(withVariant(resolve('/programs') + '/' + copy.id), { replaceState: true });
	}
	async function remove() {
		if (locked(prog)) {
			message.text = 'A Cycle is running on this Program. End the Cycle before you archive it.';
			void openSheet('proto-msg');
			return;
		}
		if (prog.used) prog.archived = true;
		else store.programs.splice(store.programs.indexOf(prog), 1);
		history.back();
	}
</script>

<div class="actions">
	<button class="btn" onclick={dup}>Duplicate</button>
	<button class="btn danger" onclick={remove}>{prog.used ? 'Archive' : 'Delete'}</button>
</div>
{#if prog.used}
	<p class="why">A Cycle has run this Program, so it can only be archived. Its history stays.</p>
{/if}

{#if openSheetName() === 'proto-msg'}
	<MessageSheet title="Locked during the Cycle" text={message.text}>
		<button class="btn" onclick={() => closeSheet()}>OK</button>
	</MessageSheet>
{/if}

<style>
	.actions {
		display: flex;
		gap: 8px;
		margin-top: 32px;
	}
	.btn {
		flex: 1;
		padding: 12px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
	}
	.danger {
		color: var(--danger);
	}
	.why {
		color: var(--muted);
		font-size: 13px;
	}
</style>
