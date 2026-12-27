<script lang="ts">
	import Dot from '#lib/components/Dot.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import IconButton from '#lib/components/IconButton.svelte';
	import {
		ADD_NOTE_ICON,
		editNote,
		NOTES_ICON,
		notesOf,
		openNotes,
		type Note
	} from './notes.svelte.js';
	import { allLogged, app, exerciseOf, type Slot } from './state.svelte.js';

	let { slot, place }: { slot: Slot; place: 'action' | 'top' | 'bottom' } = $props();

	const name = $derived(exerciseOf(slot.rx.exerciseId).name);
	const notes = $derived(notesOf(slot));
	const filled = $derived(notes.filter((note) => note.text));
	const empty = $derived(notes.filter((note) => note.kind && !note.text));

	const exercise = $derived(notes[0]);
	const session = $derived(notes.find((note) => note.key === 'session')!);
	const lines = $derived(
		filled.filter((note) => {
			if (place === 'top') {
				if (app.variant === 'D3') return note.key === 'exercise';
				return note.key !== 'last';
			}
			if (app.variant === 'D3') return note.key !== 'exercise' && note.key !== 'prescription';
			return note.key === 'last';
		})
	);
	const quote = $derived(app.variant === 'D3' && lines.find((note) => note.key === 'last'));
	const rows = $derived(lines.filter((note) => note !== quote));
	const read = (note: Note) => openNotes(slot, { mode: 'read', key: note.key });
</script>

{#snippet line(note: Note)}
	<button
		class="line state-layer"
		class:kept={note.of}
		aria-label="{note.name}, {name}: {note.text}"
		onclick={() => read(note)}
	>
		<span class="icon"><Icon icon={note.icon} size={16} /></span>
		{#if app.variant === 'D3'}<span class="when">{note.name}</span>
		{:else if note.of}<span class="when">{note.of}</span>{/if}
		<span class="text">{note.text}</span>
	</button>
{/snippet}

{#snippet add(note: Note, label: string)}
	<button
		class="line add state-layer"
		aria-label="{label}, {name}"
		onclick={() => void editNote(slot, note)}
	>
		<span class="icon"><Icon icon={ADD_NOTE_ICON} size={16} /></span>
		{label}
	</button>
{/snippet}

{#if place === 'action'}
	{#if app.variant === 'D1'}
		<span class="notes" class:none={!filled.length}>
			<IconButton
				label="Notes for {name}{filled.length ? `, ${filled.length} to read` : ''}"
				icon={filled.length ? NOTES_ICON : ADD_NOTE_ICON}
				muted={!filled.length}
				onclick={() => openNotes(slot, { mode: 'all' })}
			/>
			{#if filled.length}<span class="badge"><Dot decorative /></span>{/if}
		</span>
	{:else if app.variant === 'D2' && empty.length}
		<IconButton
			label="Add a note for {name}"
			icon={ADD_NOTE_ICON}
			muted
			onclick={() => openNotes(slot, { mode: 'add' })}
		/>
	{/if}
{:else if app.variant !== 'D1'}
	<div class={place}>
		{#if app.variant === 'D3' && place === 'top' && !exercise.text}
			{@render add(exercise, 'Add note')}
		{/if}
		{#if quote}
			<button
				class="line quote state-layer"
				aria-label="Note from last time, {name}: {quote.text}"
				onclick={() => read(quote)}
			>
				<span class="text">“{quote.text}”</span>
			</button>
		{/if}
		{#each rows as note (note.key)}{@render line(note)}{/each}
		{#if app.variant === 'D3' && place === 'bottom' && !session.text && allLogged(slot)}
			{@render add(session, 'Add note for next time')}
		{/if}
	</div>
{/if}

<style>
	.notes {
		position: relative;
		display: flex;
	}
	.badge {
		position: absolute;
		top: 10px;
		right: 8px;
		display: flex;
		pointer-events: none;
	}
	.badge :global(.dot) {
		background: var(--accent);
	}
	.line {
		display: flex;
		align-items: center;
		gap: 8px;
		width: calc(100% + 16px);
		min-height: 48px;
		margin: 0 -8px;
		padding: 0 8px;
		border-radius: var(--radius);
		text-align: left;
		font-size: 14px;
	}
	.top:not(:empty) {
		margin-bottom: -8px;
	}
	.bottom:not(:empty) {
		margin-bottom: -12px;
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
		padding-block: 4px;
	}
	.kept .when {
		flex: 1;
		min-width: 0;
	}
	.kept .text {
		flex-basis: 100%;
		padding-left: 24px;
	}
	.quote {
		align-items: flex-start;
		padding-top: 2px;
		color: var(--muted);
	}
	.add {
		color: var(--muted);
	}
</style>
