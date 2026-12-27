<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import IconButton from '#lib/components/IconButton.svelte';
	import { ADD_NOTE_ICON, LAST_ICON, NOTES_ICON, notesOf, openNotes } from './notes.svelte.js';
	import { exerciseOf, type Slot } from './state.svelte.js';

	let { slot, place }: { slot: Slot; place: 'action' | 'card' } = $props();

	const name = $derived(exerciseOf(slot.rx.exerciseId).name);
	const notes = $derived(notesOf(slot));
	const behind = $derived(notes.filter((note) => note.key !== 'last' && note.text).length);
	const last = $derived(notes.find((note) => note.key === 'last'));
</script>

{#if place === 'action'}
	<IconButton
		label="Notes for {name}{behind ? `, ${behind} to read` : ''}"
		icon={behind ? NOTES_ICON : ADD_NOTE_ICON}
		muted={!behind}
		onclick={() => openNotes(slot, 'all')}
	/>
{:else if last}
	<button class="last state-layer" onclick={() => openNotes(slot, 'last')}>
		<Icon icon={LAST_ICON} size={16} />
		<span class="when">Last session<span class="visually-hidden">, {name}:</span></span>
		<span class="text">{last.text}</span>
	</button>
{/if}

<style>
	.last {
		display: flex;
		align-items: center;
		gap: 8px;
		width: calc(100% + 16px);
		min-height: 48px;
		margin: -8px -8px -12px;
		padding: 0 8px;
		border-radius: var(--radius);
		font-size: 14px;
		line-height: 20px;
		text-align: left;
		color: var(--muted);
	}
	.when {
		flex: none;
	}
	.text {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		color: var(--ink);
	}
</style>
