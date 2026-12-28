import { closeSheet, openSheet } from '#lib/navigation/navigation.js';
import { giveFocus } from '#lib/components/focus.js';
import { motionMs } from '#lib/components/motion.js';
import type { Icon } from '#lib/navigation/destinations.js';
import { screenMoved } from './tap.js';
import { app, lastNote, type Slot } from './state.svelte.js';

const EXERCISE_ICON: Icon = { d: 'M9 3h6l-1 7 4 4H6l4-4zM12 14v7' };
const PROGRAM_ICON: Icon = { d: 'M9 3h6v4H9zM9 5H5v16h14V5h-4M9 12h6M9 16h4' };
export const LAST_ICON: Icon = { d: 'M4 12a8 8 0 1 0 2.3-5.6M4 3v4h4M12 8v4l3 2' };
export const NOTES_ICON: Icon = { d: 'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6M9 16h6' };
export const ADD_NOTE_ICON: Icon = { d: 'M12 4H5v17h14v-9M9 13h6M9 17h4M18 3v6M15 6h6' };

export type Kind = 'exercise' | 'session';

export interface Note {
	key: 'exercise' | 'session' | 'program' | 'last';
	name: string;
	icon: Icon;
	text: string;
	kind?: Kind;
}

export type View = 'all' | 'program' | 'last';

export function notesOf(slot: Slot, view: View): Note[] {
	if (view === 'program')
		return [{ key: 'program', name: 'Program note', icon: PROGRAM_ICON, text: slot.rx.note }];
	if (view === 'last')
		return [{ key: 'last', name: 'Last session', icon: LAST_ICON, text: lastNote(slot) ?? '' }];
	return [
		{
			key: 'exercise',
			kind: 'exercise',
			name: 'Every session',
			icon: EXERCISE_ICON,
			text: app.exerciseNotes[slot.rx.exerciseId] ?? ''
		},
		{ key: 'session', kind: 'session', name: 'This session', icon: NOTES_ICON, text: slot.note }
	];
}

const TITLES: Record<Kind, string> = { exercise: 'Every session', session: 'This session' };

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

export async function saveNote(): Promise<void> {
	const slot = layer.slot!;
	const text = layer.draft.trim();
	if (layer.editing!.kind === 'exercise') app.exerciseNotes[slot.rx.exerciseId] = text;
	else slot.note = text;
	layer.saved = true;
	screenMoved();
	await closeSheet();
}

export async function returnToNotes(): Promise<void> {
	layer.returns = false;
	if (layer.saved) layer.view = 'all';
	if (layer.opener?.isConnected) giveFocus(layer.opener);
	await openSheet('lifting:notes');
	await afterExit();
	const button = document.querySelector<HTMLElement>(
		`[data-edit="${layer.editing!.kind}"] button, button[data-edit="${layer.editing!.kind}"]`
	);
	if (button) giveFocus(button);
}
