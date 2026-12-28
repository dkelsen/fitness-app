import { flushSync } from 'svelte';
import { openSheet } from '#lib/navigation/navigation.js';
import { screenMoved } from './tap.js';
import { cancelEdit, draftOf, editSet, lastSets, type Slot } from './state.svelte.js';

export const entry = $state({
	id: 0,
	slot: undefined as Slot | undefined,
	index: 0,
	pushed: true
});

export function openSetSheet(slot: Slot, index: number): void {
	if (!entry.pushed) return;
	screenMoved();
	cancelEdit();
	if (slot.logged[index]) editSet(slot, index);
	const known =
		!!slot.logged[index] ||
		slot.logged.some((set) => set?.exerciseId === slot.rx.exerciseId) ||
		!!lastSets(slot).length;
	const field = draftOf(slot, index).weight || known ? 'reps' : 'weight';
	Object.assign(entry, { id: entry.id + 1, slot, index, pushed: false });
	flushSync();
	const input = document.querySelector<HTMLInputElement>(`[data-entry="${entry.id}-${field}"]`);
	input?.focus({ preventScroll: true });
	input?.select();
	void openSheet('lifting:set').then(() => (entry.pushed = true));
}
