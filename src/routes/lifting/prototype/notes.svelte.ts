import { closeSheet, isSheetOpen, openSheet } from '#lib/navigation/navigation.js';
import { tick } from 'svelte';
import { giveFocus } from '#lib/components/focus.js';
import { motionMs } from '#lib/components/motion.js';
import type { Icon } from '#lib/navigation/destinations.js';
import { screenMoved } from './tap.js';
import { app, cycleProgram, exerciseOf, lastTime, type Slot } from './state.svelte.js';

const ALWAYS_ICON: Icon = {
	d: 'M12 12c-1.8-2.4-3.3-4-5.5-4a4 4 0 0 0 0 8c2.2 0 3.7-1.6 5.5-4zM12 12c1.8 2.4 3.3 4 5.5 4a4 4 0 0 0 0-8c-2.2 0-3.7 1.6-5.5 4z'
};
export const DAY_ICON: Icon = { d: 'M9 3h6v4H9zM9 5H5v16h14V5h-4M9 12h6M9 16h4' };
const TODAY_ICON: Icon = { d: 'M4 6h16v15H4zM4 11h16M8 3v5M16 3v5M11 15h2v2h-2z' };
const LAST_ICON: Icon = { d: 'M4 12a8 8 0 1 0 2.3-5.6M4 3v4h4M12 8v4l3 2' };
const NOTE_ICON: Icon = { d: 'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6M9 16h6' };
const NEXT_ICON: Icon = { d: 'M5 21V4h13l-3 4.5 3 4.5H5' };
export const NOTES_ICON: Icon = NOTE_ICON;
export const ADD_NOTE_ICON: Icon = { d: 'M12 4H5v17h14v-9M9 13h6M9 17h4M18 3v6M15 6h6' };

export type Kind = 'exercise' | 'prescription' | 'session' | 'kept';

export interface Note {
	key: string;
	name: string;
	word: string;
	icon: Icon;
	text: string;
	of?: string;
	exerciseId?: string;
	kind?: Kind;
}

export function notesOf(slot: Slot): Note[] {
	const two = app.variant === 'D3';
	const exerciseId = slot.rx.exerciseId;
	const today = two ? 'For next time' : 'Today';
	const todayIcon = two ? NEXT_ICON : TODAY_ICON;
	const list: Note[] = [
		{
			key: 'exercise',
			kind: 'exercise',
			name: two ? 'Note' : 'Always',
			word: two ? 'Note' : 'Always',
			icon: two ? NOTE_ICON : ALWAYS_ICON,
			text: app.exerciseNotes[exerciseId] ?? ''
		}
	];
	if (!slot.swapped)
		list.push({
			key: 'prescription',
			kind: two ? undefined : 'prescription',
			name: `On ${app.session!.name}`,
			word: app.session!.name,
			icon: DAY_ICON,
			text: slot.rx.note
		});
	if (!two || slot.note || slot.logged.some(Boolean))
		list.push({
			key: 'session',
			kind: 'session',
			name: today,
			word: today,
			icon: todayIcon,
			text: slot.note
		});
	for (const [id, text] of Object.entries(slot.kept))
		list.push({
			key: `kept-${id}`,
			kind: 'kept',
			exerciseId: id,
			name: `${today} · ${exerciseOf(id).name}`,
			word: `${today} · ${exerciseOf(id).name}`,
			icon: todayIcon,
			text,
			of: exerciseOf(id).name
		});
	const last = lastTime(slot)?.note;
	if (last)
		list.push({
			key: 'last',
			name: 'Last time',
			word: 'Last time',
			icon: two ? NEXT_ICON : LAST_ICON,
			text: last
		});
	return list;
}

function titleOf(note: Note): string {
	if (note.kind === 'exercise') return 'Note for all Workout Days';
	if (note.kind === 'prescription') return `Note for ${app.session!.name}`;
	return app.variant === 'D3' ? 'Note for next time' : 'Note for today';
}

const LABELS: Record<Kind, string> = {
	exercise: 'Exercise Note',
	prescription: 'Prescription Note',
	session: 'Lifting Session Note',
	kept: 'Lifting Session Note'
};

type View = 'all' | 'add';

export const layer = $state<{
	slot?: Slot;
	view: View;
	editing?: {
		kind: Kind;
		key: string;
		title: string;
		label: string;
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

export function focusCard(slot: Slot, place = 'top'): void {
	const card = document.querySelector(`[data-slot="${slot.id}"]`);
	const target = [`[data-notes="${place}"]`, '[data-notes]', '.more', 'button']
		.map((selector) => card?.querySelector<HTMLElement>(selector))
		.find(Boolean);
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
	const fromSheet = isSheetOpen('lifting:notes');
	layer.slot = slot;
	layer.editing = {
		kind: note.kind!,
		key: note.key,
		title: titleOf(note),
		label: LABELS[note.kind!],
		exerciseId: note.exerciseId,
		of: note.of,
		before: note.text
	};
	layer.draft = note.text;
	layer.saved = false;
	layer.returns = false;
	if (fromSheet) {
		await closeSheet();
		await afterExit();
	}
	await openSheet('lifting:note');
	layer.returns = fromSheet;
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
	if (layer.returns) return;
	await tick();
	await afterExit();
	focusCard(slot, kind === 'session' && app.variant === 'D3' ? 'bottom' : 'top');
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
