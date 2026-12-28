import { closeSheet, openSheet } from '#lib/navigation/navigation.js';
import { giveFocus } from '#lib/components/focus.js';
import { motionMs } from '#lib/components/motion.js';
import type { Icon } from '#lib/navigation/destinations.js';
import { screenMoved } from './tap.js';
import { app, lastNote, type Slot } from './state.svelte.js';

export const EXERCISE_ICON: Icon = { d: 'M9 3h6l-1 7 4 4H6l4-4zM12 14v7' };
export const LAST_ICON: Icon = { d: 'M4 12a8 8 0 1 0 2.3-5.6M4 3v4h4M12 8v4l3 2' };
export const NOTES_ICON: Icon = { d: 'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6M9 16h6' };

export type Kind = 'exercise' | 'session';

// PROTOTYPE: ?notes=a, b, c or 6a to 6f picks the layout of the notes on the logging page.
const [loaded] = performance.getEntriesByType('navigation');
export const layout = new URL(loaded.name).searchParams.get('notes') ?? 'c';

export interface Note {
	key: 'exercise' | 'session' | 'last';
	name: string;
	icon: Icon;
	text: string;
	kind?: Kind;
}

export type View = 'all' | 'exercise' | 'session' | 'last';

export function notesOf(slot: Slot, view: View): Note[] {
	if (view === 'last')
		return [{ key: 'last', name: 'Last session', icon: LAST_ICON, text: lastNote(slot) ?? '' }];
	const both: Note[] = [
		{
			key: 'exercise',
			kind: 'exercise',
			name: 'Exercise Note',
			icon: EXERCISE_ICON,
			text: app.exerciseNotes[slot.rx.exerciseId] ?? ''
		},
		{ key: 'session', kind: 'session', name: 'Session Note', icon: NOTES_ICON, text: slot.note }
	];
	return view === 'all' ? both : both.filter((note) => note.key === view);
}

const TITLES: Record<Kind, string> = { exercise: 'Exercise Note', session: 'Session Note' };

export const layer = $state<{
	slot?: Slot;
	view: View;
	editing?: { kind: Kind; title: string; before: string };
	draft: string;
	saved: boolean;
	returns: boolean;
	opener?: HTMLElement;
}>({ view: 'all', draft: '', saved: false, returns: false });

export const afterExit = () =>
	new Promise((done) => setTimeout(done, motionMs('--motion-exit-duration') + 50));

export function focusCard(slot: Slot): void {
	const target = document.querySelector<HTMLElement>(`[data-slot="${slot.id}"] .actions button`);
	if (target) giveFocus(target);
}

export function openNotes(slot: Slot, view: View): void {
	screenMoved();
	layer.slot = slot;
	layer.view = view;
	layer.returns = false;
	layer.opener = document.activeElement as HTMLElement;
	void openSheet('lifting:notes');
}

export async function editNote(slot: Slot, note: Note): Promise<void> {
	screenMoved();
	layer.slot = slot;
	layer.editing = { kind: note.kind!, title: TITLES[note.kind!], before: note.text };
	layer.draft = note.text;
	layer.saved = false;
	layer.returns = false;
	await closeSheet();
	await afterExit();
	await openSheet('lifting:note');
	layer.returns = true;
}

// The first note of its kind, straight from the menu (layouts a and b).
export function addNote(slot: Slot, kind: Kind): void {
	screenMoved();
	layer.opener = undefined;
	layer.slot = slot;
	layer.editing = { kind, title: TITLES[kind], before: '' };
	layer.draft = '';
	layer.saved = false;
	layer.returns = false;
	void openSheet('lifting:note');
}

export async function saveNote(): Promise<void> {
	const slot = layer.slot!;
	const text = layer.draft.trim();
	if (layer.editing!.kind === 'exercise') app.exerciseNotes[slot.rx.exerciseId] = text;
	else slot.note = text;
	layer.saved = true;
	// Layouts a and b go back to the card, c goes back to the Notes sheet.
	if (layout === 'a' || layout === 'b') layer.returns = false;
	screenMoved();
	await closeSheet();
	if (layout !== 'a' && layout !== 'b') return;
	await afterExit();
	if (layer.opener?.isConnected) giveFocus(layer.opener);
	else focusCard(slot);
}

export async function returnToNotes(): Promise<void> {
	layer.returns = false;
	if (layer.opener?.isConnected) giveFocus(layer.opener);
	await openSheet('lifting:notes');
	await afterExit();
	const button = document.querySelector<HTMLElement>(
		`[data-edit="${layer.editing!.kind}"] button, button[data-edit="${layer.editing!.kind}"]`
	);
	if (button) giveFocus(button);
}
