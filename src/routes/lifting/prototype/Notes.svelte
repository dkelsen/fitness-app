<script lang="ts">
	import Icon from '#lib/components/Icon.svelte';
	import IconButton from '#lib/components/IconButton.svelte';
	import {
		EXERCISE_ICON,
		LAST_ICON,
		layout,
		NOTES_ICON,
		notesOf,
		openNotes
	} from './notes.svelte.js';
	import { exerciseOf, lastNote, type Slot } from './state.svelte.js';

	let { slot, place }: { slot: Slot; place: 'action' | 'lines' | 'card' } = $props();

	const name = $derived(exerciseOf(slot.rx.exerciseId).name);
	const behind = $derived(notesOf(slot, 'all').filter((note) => note.text).length);
	const last = $derived(lastNote(slot));
	const lines = $derived(
		notesOf(slot, layout === 'a' ? 'exercise' : 'all').filter((note) => note.text)
	);
</script>

{#if place === 'action'}
	{#if layout === 'a' && slot.note}
		<IconButton
			label="Note for this session, {name}"
			icon={NOTES_ICON}
			muted
			onclick={() => openNotes(slot, 'session')}
		/>
	{:else if layout === 'c' && behind}
		<IconButton
			label="Notes for {name}, {behind} to read"
			icon={NOTES_ICON}
			muted
			onclick={() => openNotes(slot, 'all')}
		/>
	{/if}
{:else if place === 'lines'}
	{#if layout !== 'c'}
		{#each lines as note (note.key)}
			<button
				class="last line state-layer"
				onclick={() => openNotes(slot, note.key as 'exercise' | 'session')}
			>
				<Icon icon={note.key === 'exercise' ? EXERCISE_ICON : NOTES_ICON} size={16} />
				<span class="visually-hidden">{note.name}, {name}:</span>
				<span class="text">
					{#if layout === 'b'}<span class="kind" aria-hidden="true">{note.name}</span>{/if}
					{note.text}
				</span>
			</button>
		{/each}
	{/if}
{:else if last}
	<button
		class="last state-layer"
		class:spaced={layout !== 'c'}
		onclick={() => openNotes(slot, 'last')}
	>
		<Icon icon={LAST_ICON} size={16} />
		<span class="visually-hidden">Last session, {name}:</span>
		<span class="text">
			{#if layout === 'b'}<span class="kind" aria-hidden="true">Last session</span>{/if}
			{last}
		</span>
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
	.spaced {
		margin-top: 8px;
	}
	.line {
		margin: -10px -8px 8px;
	}
	.line + .line {
		margin-top: 8px;
	}
	.kind {
		margin-right: 4px;
		font-weight: 700;
		color: var(--ink);
	}
	.text {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
</style>
