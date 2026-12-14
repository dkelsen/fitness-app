<!--
	Sync check: a hidden page (not in the menu) to watch sync work between real Devices on
	staging. Add, edit and delete short test notes. Temporary: Slice 2 deletes it.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import type { Readable } from 'svelte/store';
	import { deviceStore } from '#lib/device-store.js';
	import { NOTE } from '#lib/sync/sync-check.js';
	import type { Shown } from '#lib/sync/store.js';
	import { newId } from '#lib/sync/uuid.js';

	let notes = $state<Readable<Shown[] | undefined>>();
	let newText = $state('');
	let editing = $state<{ id: string; text: string }>();

	onMount(async () => {
		notes = (await deviceStore()).live(NOTE.name);
	});

	async function add(event: SubmitEvent) {
		event.preventDefault();
		const text = newText.trim();
		if (!text) return;
		newText = '';
		await (await deviceStore()).write(NOTE.name, newId(), { text });
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		if (!editing) return;
		const { id, text } = editing;
		editing = undefined;
		await (await deviceStore()).write(NOTE.name, id, { text });
	}

	async function remove(id: string) {
		await (await deviceStore()).remove(NOTE.name, id);
	}
</script>

<main>
	<h1 class="title">Sync check</h1>
	<p>Test notes. They sync to your other Devices. Only staging has this page.</p>

	<form onsubmit={add}>
		<input aria-label="New note" placeholder="New note" bind:value={newText} />
		<button type="submit">Add</button>
	</form>

	<ul>
		{#each $notes ?? [] as note (note.id)}
			<li>
				{#if editing?.id === note.id}
					<form onsubmit={save}>
						<input aria-label="Note" bind:value={editing.text} />
						<button type="submit">Save</button>
					</form>
				{:else}
					<span class="text">{note.text}</span>
					<button
						onclick={() =>
							(editing = { id: note.id, text: typeof note.text === 'string' ? note.text : '' })}
					>
						Edit
					</button>
					<button onclick={() => void remove(note.id)}>Delete</button>
				{/if}
			</li>
		{/each}
	</ul>
</main>

<style>
	main {
		padding: 24px 20px 20px;
	}
	p {
		color: var(--muted);
		margin: 8px 0 12px;
	}
	form {
		display: flex;
		gap: 8px;
		flex: 1;
	}
	input {
		flex: 1;
		min-width: 0;
		padding: 10px;
		font: inherit;
	}
	button {
		padding: 10px 12px;
		font: inherit;
	}
	ul {
		list-style: none;
		margin: 16px 0 0;
		padding: 0;
	}
	li {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 8px 0;
		border-bottom: 1px solid var(--line);
	}
	.text {
		flex: 1;
		overflow-wrap: anywhere;
	}
</style>
