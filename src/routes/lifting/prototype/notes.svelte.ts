import { closeSheet, openSheet } from '#lib/navigation/navigation.js';
import { giveFocus } from '#lib/components/focus.js';
import { motionMs } from '#lib/components/motion.js';
import type { Icon } from '#lib/navigation/destinations.js';
import { screenMoved } from './tap.js';
import { app, cycleProgram, exerciseOf, lastTime, type Slot } from './state.svelte.js';

const EXERCISE_ICON: Icon = {
	d: 'M12 12c-1.8-2.4-3.3-4-5.5-4a4 4 0 0 0 0 8c2.2 0 3.7-1.6 5.5-4zM12 12c1.8 2.4 3.3 4 5.5 4a4 4 0 0 0 0-8c-2.2 0-3.7 1.6-5.5 4z'
};
const PROGRAM_ICON: Icon = { d: 'M9 3h6v4H9zM9 5H5v16h14V5h-4M9 12h6M9 16h4' };
const SESSION_ICON: Icon = { d: 'M4 6h16v15H4zM4 11h16M8 3v5M16 3v5M11 15h2v2h-2z' };
export const LAST_ICON: Icon = { d: 'M4 12a8 8 0 1 0 2.3-5.6M4 3v4h4M12 8v4l3 2' };
export const NOTES_ICON: Icon = { d: 'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6M9 16h6' };
export const ADD_NOTE_ICON: Icon = { d: 'M12 4H5v17h14v-9M9 13h6M9 17h4M18 3v6M15 6h6' };
export { PROGRAM_ICON };

export type Kind = 'exercise' | 'prescription' | 'session' | 'kept';

export interface Note {
	key: string;
	name: string;
	icon: Icon;
	text: string;
	of?: string;
	exerciseId?: string;
	kind?: Kind;
}

export function notesOf(slot: Slot): Note[] {
	const exerciseId = slot.rx.exerciseId;
	const list: Note[] = [
		{
			key: 'exercise',
			kind: 'exercise',
			name: 'Exercise note',
			icon: EXERCISE_ICON,
			text: app.exerciseNotes[exerciseId] ?? ''
		}
	];
	if (!slot.swapped)
		list.push({
			key: 'prescription',
			kind: 'prescription',
			name: 'Program note',
			icon: PROGRAM_ICON,
			text: slot.rx.note
		});
	list.push({
		key: 'session',
		kind: 'session',
		name: 'Session note',
		icon: SESSION_ICON,
		text: slot.note
	});
	for (const [id, text] of Object.entries(slot.kept))
		list.push({
			key: `kept-${id}`,
			kind: 'kept',
			exerciseId: id,
			name: `Session note · ${exerciseOf(id).name}`,
			icon: SESSION_ICON,
			text,
			of: exerciseOf(id).name
		});
	const last = lastTime(slot)?.note;
	if (last) list.push({ key: 'last', name: 'Last session', icon: LAST_ICON, text: last });
	return list;
}

const TITLES: Record<Kind, string> = {
	exercise: 'Exercise note',
	prescription: 'Program note',
	session: 'Session note',
	kept: 'Session note'
};

type View = 'all' | 'last';

export const layer = $state<{
	slot?: Slot;
	view: View;
	editing?: {
		kind: Kind;
		key: string;
		title: string;
		exerciseId?: string;
		of?: string;
		before: string;
	};
	draft: string;
	saved: boolean;
	returns: boolean;
	opener?: HTMLElement;
}>({ view: 'all', draft: '', saved: false, returns: false });

export const afterExit = () =>
	new Promise((done) => setTimeout(done, motionMs('--motion-exit-duration') + 50));

export function focusCard(slot: Slot): void {
	const target = document.querySelector<HTMLElement>(`[data-slot="${slot.id}"] button`);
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
	layer.editing = {
		kind: note.kind!,
		key: note.key,
		title: TITLES[note.kind!],
		exerciseId: note.exerciseId,
		of: note.of,
		before: note.text
	};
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
	const { kind, exerciseId } = layer.editing!;
	if (kind === 'exercise') app.exerciseNotes[slot.rx.exerciseId] = text;
	else if (kind === 'session') slot.note = text;
	else if (kind === 'kept') {
		if (text) slot.kept[exerciseId!] = text;
		else delete slot.kept[exerciseId!];
	} else {
		slot.rx.note = text;
		const planned = cycleProgram()
			?.days.find((day) => day.id === app.session!.dayId)
			?.rx.find((rx) => rx.id === slot.id);
		if (planned) planned.note = text;
	}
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
		`[data-edit="${layer.editing!.key}"] button, button[data-edit="${layer.editing!.key}"]`
	);
	if (button) giveFocus(button);
}
