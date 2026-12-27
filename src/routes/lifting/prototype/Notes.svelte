<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import IconButton from '#lib/components/IconButton.svelte';
	import TextButton from '#lib/components/TextButton.svelte';
	import { ADD_ICON } from '#lib/components/icons.js';
	import {
		ADD_NOTE_ICON,
		editNote,
		NOTES_ICON,
		notesOf,
		openNotes,
		type Note
	} from './notes.svelte.js';
	import { app, exerciseOf, type Slot } from './state.svelte.js';

	let { slot, place }: { slot: Slot; place: 'action' | 'top' | 'bottom' } = $props();

	const name = $derived(exerciseOf(slot.rx.exerciseId).name);
	const notes = $derived(notesOf(slot));
	const filled = $derived(notes.filter((note) => note.text));
	const empty = $derived(notes.filter((note) => note.kind && !note.text));

	const three = $derived(app.variant === 'D3');
	const session = $derived(notes.find((note) => note.key === 'session'));
	const started = $derived(slot.logged.some(Boolean));
	const plain = $derived(
		three && place === 'top' && !started
			? filled.find((note) => note.key === 'prescription')
			: undefined
	);
	const lines = $derived(
		filled.filter((note) => {
			if (note.key === 'prescription' && three) return false;
			if (place === 'top') return three ? note.key === 'exercise' : note.key !== 'last';
			return three ? note.key !== 'exercise' : note.key === 'last';
		})
	);
	const offer = $derived(
		three && place === 'bottom' && started && session && !session.text ? session : undefined
	);
</script>

{#snippet line(note: Note, words: boolean)}
	<span class="line" class:kept={note.of}>
		<span class="icon"><Icon icon={note.icon} size={16} /></span>
		{#if words}<span class="when">{note.word}</span>
		{:else}<span class="visually-hidden">{note.word}</span>{/if}
		<span class="text">{note.text}</span>
	</span>
{/snippet}

{#if place === 'action'}
	{#if app.variant === 'D1'}
		<IconButton
			label="Notes for {name}{filled.length ? `, ${filled.length} to read` : ''}"
			icon={filled.length ? NOTES_ICON : ADD_NOTE_ICON}
			muted={!filled.length}
			onclick={() => openNotes(slot, 'all')}
		/>
	{:else if app.variant === 'D2' && empty.length}
		<IconButton
			label="Add a note for {name}"
			icon={ADD_NOTE_ICON}
			muted
			onclick={() => openNotes(slot, 'add')}
		/>
	{/if}
{:else if app.variant !== 'D1' && (plain || lines.length || offer)}
	<div class="notes">
		{#if plain}{@render line(plain, false)}{/if}
		{#if lines.length}
			<button class="group state-layer" data-notes={place} onclick={() => openNotes(slot, 'all')}>
				<span class="visually-hidden">Notes for {name}.</span>
				{#each lines as note (note.key)}{@render line(note, true)}{/each}
			</button>
		{/if}
		{#if offer}
			<span class="offer" data-notes-add>
				<TextButton icon={ADD_ICON} muted onclick={() => void editNote(slot, offer)}>
					Add note for next time<span class="visually-hidden">, {name}</span>
				</TextButton>
			</span>
		{/if}
	</div>
{/if}

<style>
	.notes {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.group {
		display: flex;
		flex-direction: column;
		gap: 8px;
		width: calc(100% + 16px);
		margin: -8px;
		padding: 8px;
		border-radius: var(--radius);
		text-align: left;
	}
	.line {
		display: flex;
		align-items: center;
		gap: 8px;
		min-width: 0;
		font-size: 14px;
		line-height: 20px;
	}
	.icon {
		display: flex;
		color: var(--muted);
	}
	.when {
		flex: none;
		color: var(--muted);
	}
	.text {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.kept {
		flex-wrap: wrap;
		row-gap: 0;
	}
	.kept .when {
		flex: 1;
		min-width: 0;
	}
	.kept .text {
		flex-basis: 100%;
		padding-left: 24px;
	}
	.offer {
		margin: -4px 0 -12px -12px;
	}
</style>
