<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import IconButton from '#lib/components/IconButton.svelte';
	import { ADD_NOTE_ICON, LAST_ICON, NOTES_ICON, notesOf, openNotes } from './notes.svelte.js';
	import { exerciseOf, lastNote, type Slot } from './state.svelte.js';

	let { slot, place }: { slot: Slot; place: 'action' | 'card' } = $props();

	const name = $derived(exerciseOf(slot.rx.exerciseId).name);
	const behind = $derived(notesOf(slot, 'all').filter((note) => note.text).length);
	const last = $derived(lastNote(slot));
</script>

{#if place === 'action'}
	<IconButton
		label="Notes for {name}{behind ? `, ${behind} to read` : ''}"
		icon={behind ? NOTES_ICON : ADD_NOTE_ICON}
		muted
		onclick={() => openNotes(slot, 'all')}
	/>
{:else if last}
	<button class="last state-layer" onclick={() => openNotes(slot, 'last')}>
		<Icon icon={LAST_ICON} size={16} />
		<span class="visually-hidden">Last session, {name}:</span>
		<span class="text">{last}</span>
	</button>
{/if}

<style>
	.last {
		display: flex;
		align-items: center;
		gap: 8px;
		width: calc(100% + 16px);
		height: 48px;
		margin: 0 -8px -14px;
		padding: 0 8px;
		border-radius: var(--radius);
		font-size: 14px;
		line-height: 20px;
		text-align: left;
		color: var(--muted);
	}
	.text {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
</style>
