<script lang="ts">
	import FullScreenDialog from '#lib/components/FullScreenDialog.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Sheet from '#lib/components/Sheet.svelte';
	import TextButton from '#lib/components/TextButton.svelte';
	import { ADD_ICON } from '#lib/components/icons.js';
	import { focusWhenOpen } from '#lib/components/focus.js';
	import { isSheetOpen } from '#lib/navigation/navigation.js';
	import { editNote, layer, notesOf, saveNote } from './notes.svelte.js';
	import { exerciseOf } from './state.svelte.js';

	const slot = $derived(layer.slot);
	const name = $derived(slot ? exerciseOf(slot.rx.exerciseId).name : '');
	const notes = $derived(slot && isSheetOpen('lifting:notes') ? notesOf(slot) : []);
	const view = $derived(layer.view);
	const shown = $derived(
		notes.filter((note) => {
			if (view.mode === 'read') return note.key === view.key;
			if (view.mode === 'add') return !!note.kind && !note.text;
			return true;
		})
	);
</script>

{#if slot && isSheetOpen('lifting:notes')}
	<Sheet name="lifting:notes" label="Notes, {name}">
		<div class="note-sheet">
			<h2>{name}</h2>
			{#each shown as note (note.key)}
				{#if view.mode === 'add'}
					<button class="choice state-layer" onclick={() => void editNote(slot, note)}>
						<Icon icon={note.icon} />
						<span>{note.name}</span>
						<Icon icon={ADD_ICON} />
					</button>
				{:else}
					<section>
						<div class="head">
							<h3><Icon icon={note.icon} size={20} />{note.name}</h3>
							{#if note.kind}
								<TextButton onclick={() => void editNote(slot, note)}>
									{note.text ? 'Edit' : 'Add note'}<span class="visually-hidden">
										: {note.name}
									</span>
								</TextButton>
							{/if}
						</div>
						{#if note.text}<p>{note.text}</p>{/if}
					</section>
				{/if}
			{/each}
		</div>
	</Sheet>
{/if}

{#if slot && layer.editing && isSheetOpen('lifting:note')}
	<FullScreenDialog
		name="lifting:note"
		title={layer.editing.name}
		subtitle={name}
		dirty={() => !layer.saved && layer.draft !== layer.editing!.before}
		keep={() => {}}
		onsave={() => void saveNote()}
	>
		<div class="text-field">
			<textarea
				aria-label={layer.editing.name}
				rows="6"
				bind:value={layer.draft}
				{@attach (element: HTMLElement) => focusWhenOpen(element)}></textarea>
		</div>
	</FullScreenDialog>
{/if}

<style>
	h2 {
		margin: 0 0 8px;
		font-size: 20px;
		line-height: 1.25;
		overflow-wrap: anywhere;
	}
	section {
		padding: 4px 0 8px;
	}
	section + section {
		border-top: 1px solid var(--line);
	}
	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		min-height: 48px;
		margin-right: -16px;
	}
	h3 {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		color: var(--muted);
		font-size: 14px;
		font-weight: 500;
		overflow-wrap: anywhere;
	}
	p {
		margin: 0;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.choice {
		display: flex;
		align-items: center;
		gap: 16px;
		width: 100%;
		min-height: 56px;
		padding: 0 8px;
		border-radius: var(--radius);
		text-align: left;
	}
	.choice span {
		flex: 1;
	}
</style>
