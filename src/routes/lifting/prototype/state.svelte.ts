/* eslint-disable local/no-comments -- the PROTOTYPE marker of a throwaway module */
// PROTOTYPE (throwaway, never merged). In memory only: no Dexie, no sync, no server.
// Question: how does the Owner log a Lifting Session? Three layouts of the logging page
// (?variant=D4 Last time in the box, D5 Range and last time, D6 Last time line): the same cards,
// only the Set boxes differ. See issue #14.
// All logic lives here, so that a variant only does layout.
import { SvelteMap, SvelteSet } from 'svelte/reactivity';
import { closeSnackbar, showSnackbar } from '#lib/snackbar/snackbar.svelte.js';
import {
	exerciseNotes,
	exercises,
	past,
	programs,
	type Day,
	type Past,
	type Program,
	type Rx,
	type Value
} from './data.js';

export type Variant = 'D4' | 'D5' | 'D6';
export type Seed = 'none' | 'mid' | 'progress';
export type CellState = 'done' | 'skipped' | 'next' | 'upcoming';

export interface Cycle {
	programId: string;
	weeks: number;
	status: Record<string, 'done' | 'skipped'>;
}

export interface Logged extends Value {
	exerciseId: string;
	timed: boolean;
}

export interface Slot {
	id: string;
	rx: Rx;
	swapped: boolean;
	logged: (Logged | undefined)[];
	note: string;
	kept: Record<string, string>;
}

export interface Session {
	week: number;
	day: number;
	dayId: string;
	name: string;
	slots: Slot[];
	last?: string;
}

export interface SetRef {
	slot: Slot;
	index: number;
}

export interface Group {
	id: string;
	slots: Slot[];
	sets: SetRef[];
}

interface Draft {
	weight?: string;
	reps?: string;
}

type Unlogged = Record<string, Record<string, Record<string, string>>>;

const noNotes = (): Unlogged => ({});

export const app = $state({
	variant: 'D4',
	seed: 'mid',
	exercises: exercises(),
	programs: programs(),
	history: past(),
	exerciseNotes: exerciseNotes(),
	cycle: undefined as Cycle | undefined,
	session: undefined as Session | undefined,
	editing: undefined as string | undefined,
	invalid: undefined as { key: string; weight: boolean; reps: boolean } | undefined,
	homeScroll: 0,
	// The notes of a Workout Day that was left before its first Set: day, slot, Exercise.
	unlogged: noNotes(),
	homeWeek: undefined as number | undefined,
	viewing: undefined as { week: number; day: number } | undefined
});

const drafts = new SvelteMap<string, Draft>();

export const exerciseOf = (id: string) => app.exercises.find((exercise) => exercise.id === id)!;
export const programOf = (id: string): Program | undefined =>
	app.programs.find((program) => program.id === id);
export const cycleProgram = () => programOf(app.cycle?.programId ?? '');
export const keyOf = (slot: Slot, index: number) => `${slot.id}:${index}`;
const cellKey = (week: number, day: number) => `${week}-${day}`;

export function dayAt(week: number, day: number, program = cycleProgram()!): Day {
	return program.days[((week - 1) * program.perWeek + day - 1) % program.days.length];
}

export function nextCell(): { week: number; day: number } | undefined {
	const cycle = app.cycle;
	if (!cycle) return;
	const { perWeek } = cycleProgram()!;
	for (let week = 1; week <= cycle.weeks; week++)
		for (let day = 1; day <= perWeek; day++)
			if (!cycle.status[cellKey(week, day)]) return { week, day };
}

export function cellState(week: number, day: number): CellState {
	const status = app.cycle?.status[cellKey(week, day)];
	if (status) return status;
	const next = nextCell();
	return next?.week === week && next.day === day ? 'next' : 'upcoming';
}

export const startable = (week: number, day: number) =>
	!app.cycle?.status[cellKey(week, day)] && nextCell()?.week === week;

export function startCycle(programId: string, weeks: number): void {
	app.homeWeek = undefined;
	app.cycle = { programId, weeks, status: {} };
	app.session = undefined;
}

export const inProgress = () =>
	app.session?.slots.some((slot) => slot.logged.some(Boolean)) ? app.session : undefined;

function newSlot(rx: Rx): Slot {
	return { id: rx.id, rx: { ...rx }, swapped: false, logged: [], note: '', kept: {} };
}

function offerUndo(text: string, undo: () => void): void {
	showSnackbar({ text, action: { label: 'Undo', run: undo } });
}

export function openDay(week: number, day: number): boolean {
	const running = inProgress();
	if (running) return running.week === week && running.day === day;
	const planned = dayAt(week, day);
	app.homeWeek = week;
	drafts.clear();
	app.editing = app.invalid = undefined;
	app.session = {
		week,
		day,
		dayId: planned.id,
		name: planned.name,
		slots: planned.rx.map(newSlot)
	};
	// Seed data: one Exercise has every kind of note.
	if (week === 3 && day === 2) app.session.slots[0].note = 'Left shoulder feels tight.';
	for (const slot of app.session.slots) {
		const notes = app.unlogged[planned.id]?.[slot.id];
		if (!notes) continue;
		const { [slot.rx.exerciseId]: note = '', ...kept } = notes;
		slot.note = note;
		slot.kept = kept;
	}
	return true;
}

export function leaveSession(): void {
	app.editing = app.invalid = undefined;
	const session = app.session;
	if (!session || inProgress()) return;
	app.unlogged[session.dayId] = Object.fromEntries(
		session.slots.map((slot) => [slot.id, { ...slot.kept, [slot.rx.exerciseId]: slot.note }])
	);
	app.session = undefined;
}

export function skipDay(week: number, day: number): void {
	const cycle = app.cycle;
	if (!cycle) return;
	const key = cellKey(week, day);
	const { name } = dayAt(week, day);
	app.homeWeek = undefined;
	cycle.status[key] = 'skipped';
	const ended = !nextCell();
	if (ended) app.cycle = undefined;
	offerUndo(`${name} skipped`, () => {
		if (ended) app.cycle ??= cycle;
		if (cycle.status[key] === 'skipped') delete cycle.status[key];
	});
}

export const setCount = (slot: Slot) => Math.max(slot.rx.sets, slot.logged.length);

export function groups(): Group[] {
	const result: Slot[][] = [];
	let joined = false;
	for (const slot of app.session?.slots ?? []) {
		if (joined) result.at(-1)!.push(slot);
		else result.push([slot]);
		joined = !!slot.rx.supersetWithNext;
	}
	return result.map((slots) => {
		const rounds = Math.max(...slots.map(setCount));
		const sets: SetRef[] = [];
		for (let index = 0; index < rounds; index++)
			for (const slot of slots) if (index < setCount(slot)) sets.push({ slot, index });
		return { id: slots[0].id, slots, sets };
	});
}

export function supersetLabels(list: Rx[]): string[] {
	let letter = -1;
	let place = 0;
	return list.map((rx, at) => {
		const linked = !!list[at - 1]?.supersetWithNext;
		if (linked) place += 1;
		else [letter, place] = [letter + 1, 1];
		const name = 'ABCDEFGHIJ'[letter];
		return linked || rx.supersetWithNext ? `${name}${place}` : name;
	});
}

export function labelOf(slot: Slot): string {
	const slots = app.session?.slots ?? [];
	return supersetLabels(slots.map((other) => other.rx))[
		slots.findIndex((other) => other.id === slot.id)
	];
}

export function nextSet(): SetRef | undefined {
	const all = groups();
	const last = app.session?.last;
	const has = (ref: SetRef) => keyOf(ref.slot, ref.index) === last;
	const at = all.findIndex((group) => group.sets.some(has));
	const open = (ref: SetRef) => !ref.slot.logged[ref.index];
	if (at >= 0) {
		const { sets } = all[at];
		const from = sets.findIndex(has);
		const inGroup = [...sets.slice(from), ...sets.slice(0, from)].find(open);
		if (inGroup) return inGroup;
	}
	return [...all.slice(at + 1), ...all.slice(0, at + 1)].flatMap((group) => group.sets).find(open);
}

function defaultWeight(slot: Slot, index: number): string {
	const same = (logged?: Logged) => logged?.exerciseId === slot.rx.exerciseId;
	let found = slot.logged.slice(0, index).findLast(same);
	if (!found) {
		for (const other of app.session!.slots) {
			if (other === slot) break;
			found = other.logged.findLast(same) ?? found;
		}
	}
	const weight = found ? found.weight : lastEntry(slot)?.sets[0].weight;
	return weight === undefined ? '' : String(weight);
}

export function draftOf(slot: Slot, index: number): { weight: string; reps: string } {
	const draft = drafts.get(keyOf(slot, index));
	return {
		weight: draft?.weight ?? defaultWeight(slot, index),
		reps: draft?.reps ?? ''
	};
}

export function type(slot: Slot, index: number, field: keyof Draft, text: string): void {
	const key = keyOf(slot, index);
	const clean = text
		.replace(',', '.')
		.replace(/[^\d.]/g, '')
		.slice(0, field === 'reps' ? 5 : 6);
	drafts.set(key, { ...drafts.get(key), [field]: clean });
	if (app.invalid?.key === key) app.invalid[field] = false;
}

export function errorOf(slot: Slot, index: number, timed: boolean) {
	const invalid = app.invalid;
	if (invalid?.key !== keyOf(slot, index)) return;
	const typed = draftOf(slot, index).reps;
	const unit = timed ? 'seconds' : 'reps';
	const wrong = timed ? 'Enter whole seconds.' : 'Use whole or half reps.';
	return {
		weight: invalid.weight ? 'Enter a number.' : undefined,
		reps: invalid.reps ? (typed ? wrong : `Enter the ${unit}.`) : undefined
	};
}

export function logSet(slot: Slot, index: number): boolean {
	const session = app.session!;
	const key = keyOf(slot, index);
	const { weight, reps } = draftOf(slot, index);
	const old = slot.logged[index];
	const timed = old?.timed ?? exerciseOf(slot.rx.exerciseId).timed;
	const count = Number(reps);
	const badWeight = !!weight && !Number.isFinite(Number(weight));
	const badReps = !(count > 0) || !Number.isInteger(timed ? count : count * 2);
	if (badWeight || badReps) {
		app.invalid = { key, weight: badWeight, reps: badReps };
		return false;
	}
	slot.logged[index] = {
		exerciseId: old?.exerciseId ?? slot.rx.exerciseId,
		timed,
		weight: weight ? Number(weight) : undefined,
		reps: Number(reps)
	};
	if (!old) session.last = key;
	drafts.delete(key);
	app.editing = app.invalid = undefined;
	return true;
}

export function editSet(slot: Slot, index: number): void {
	const logged = slot.logged[index]!;
	const key = keyOf(slot, index);
	if (app.editing) drafts.delete(app.editing);
	drafts.set(key, {
		weight: logged.weight === undefined ? '' : String(logged.weight),
		reps: String(logged.reps)
	});
	app.editing = key;
}

export function cancelEdit(): void {
	if (app.editing) drafts.delete(app.editing);
	app.editing = app.invalid = undefined;
}

export function clearSet(slot: Slot, index: number): void {
	const session = app.session!;
	const cycle = app.cycle!;
	const cell = cellKey(session.week, session.day);
	const key = keyOf(slot, index);
	const last = session.last;
	const cleared = $state.snapshot(slot.logged[index]);
	slot.logged[index] = undefined;
	while (slot.logged.length && !slot.logged.at(-1)) slot.logged.pop();
	session.last = key;
	cancelEdit();
	offerUndo(`${exerciseOf(cleared!.exerciseId).name} Set ${index + 1} cleared`, () => {
		if (app.cycle !== cycle || cycle.status[cell]) return;
		if (app.session?.week !== session.week || app.session.day !== session.day) {
			if (inProgress()) return;
			app.session = session;
		}
		const shown = app.session.slots.find((other) => other.id === slot.id)!;
		if (shown.logged[index]) return;
		if (app.editing === key) cancelEdit();
		shown.logged[index] = cleared;
		if (app.session.last === key) app.session.last = last;
	});
}

export function valueText(value: Value, timed: boolean): string {
	const weight = value.weight === undefined ? 'BW' : `${value.weight} kg`;
	return `${weight} × ${value.reps}${timed ? ' s' : ''}`;
}

export function rangeText({ from, to }: { from: number; to: number }, timed: boolean): string {
	return `${from === to ? from : `${from}–${to}`}${timed ? ' s' : ''}`;
}

export interface LastTime {
	text: string;
	note?: string;
}

function lastEntry(slot: Slot): Past | undefined {
	const { exerciseId, from, to } = slot.rx;
	const mine = app.history.filter((entry) => entry.exerciseId === exerciseId);
	const exact = mine.findLast((entry) => !entry.free && entry.from === from && entry.to === to);
	return exact ?? mine.at(-1);
}

export const lastSets = (slot: Slot): Value[] => lastEntry(slot)?.sets ?? [];

export function lastTime(slot: Slot): LastTime | undefined {
	const entry = lastEntry(slot);
	if (!entry) return;
	const { exerciseId } = slot.rx;
	const timed = exerciseOf(exerciseId).timed;
	const unit = timed ? ' s' : '';
	const [first] = entry.sets;
	const oneWeight = entry.sets.every((set) => set.weight === first.weight);
	const weight = first.weight === undefined ? 'BW' : `${first.weight} kg`;
	return {
		text: oneWeight
			? `${weight} × ${entry.sets.map((set) => set.reps).join(', ')}${unit}`
			: entry.sets.map((set) => valueText(set, timed)).join(', '),
		note: entry.note
	};
}

export const allLogged = (slot: Slot) =>
	Array.from({ length: setCount(slot) }, (_, index) => slot.logged[index]).every(Boolean);

export const missingCount = () =>
	(app.session?.slots ?? []).reduce(
		(sum, slot) => sum + setCount(slot) - slot.logged.filter(Boolean).length,
		0
	);

export function finish(): void {
	const session = app.session!;
	for (const slot of session.slots) {
		const done = slot.logged.filter((set) => set !== undefined);
		for (const exerciseId of new SvelteSet(done.map((set) => set.exerciseId))) {
			app.history.push({
				exerciseId,
				from: slot.rx.from,
				to: slot.rx.to,
				sets: done.filter((set) => set.exerciseId === exerciseId),
				note: (exerciseId === slot.rx.exerciseId ? slot.note : slot.kept[exerciseId]) || undefined
			});
		}
	}
	const cycle = app.cycle!;
	cycle.status[cellKey(session.week, session.day)] = 'done';
	delete app.unlogged[session.dayId];
	app.session = undefined;
	app.editing = undefined;
	app.homeWeek = undefined;
	if (!nextCell()) app.cycle = undefined;
}

export function swap(slot: Slot, exerciseId: string, update?: Omit<Rx, 'id' | 'exerciseId'>): void {
	const session = app.session!;
	const before = $state.snapshot(slot);
	const typed = [...drafts].filter(([key]) => key.startsWith(`${slot.id}:`));
	const planned = update
		? programOf(app.cycle!.programId)!
				.days.find((day) => day.id === session.dayId)!
				.rx.find((rx) => rx.id === slot.id)
		: undefined;
	const plannedBefore = planned && $state.snapshot(planned);
	for (let index = 0; index < setCount(slot); index++)
		if (!slot.logged[index]) drafts.delete(keyOf(slot, index));
	const old = slot.rx.exerciseId;
	if (slot.note && slot.logged.some((set) => set?.exerciseId === old)) slot.kept[old] = slot.note;
	slot.note = slot.kept[exerciseId] ?? '';
	delete slot.kept[exerciseId];
	if (planned) {
		Object.assign(planned, update, { exerciseId });
		Object.assign(slot.rx, update, { exerciseId });
		slot.swapped = false;
	} else {
		slot.rx.exerciseId = exerciseId;
		slot.swapped = true;
		slot.rx.note = '';
	}
	offerUndo(`Swapped to ${exerciseOf(exerciseId).name}`, () => {
		if (planned) Object.assign(planned, plannedBefore);
		if (app.session !== session) {
			const shown =
				app.session?.dayId === session.dayId &&
				app.session.slots.find((other) => other.id === slot.id);
			if (planned && shown) shown.rx = { ...plannedBefore! };
			return;
		}
		const added = slot.logged.some((set) => set?.exerciseId === exerciseId) ? slot.note : '';
		slot.rx = { ...before.rx };
		slot.swapped = before.swapped;
		slot.note = before.note;
		slot.kept = added ? { ...before.kept, [exerciseId]: added } : { ...before.kept };
		for (const [key, draft] of typed)
			if (!slot.logged[Number(key.split(':')[1])]) drafts.set(key, draft);
	});
}

export function seed(name: Seed): void {
	app.seed = name;
	app.exercises = exercises();
	app.programs = programs();
	app.history = past();
	app.exerciseNotes = exerciseNotes();
	app.session = undefined;
	app.editing = app.invalid = undefined;
	app.homeScroll = 0;
	app.unlogged = noNotes();
	app.homeWeek = app.viewing = undefined;
	drafts.clear();
	closeSnackbar();
	if (name === 'none') {
		app.cycle = undefined;
		return;
	}
	app.cycle = { programId: 'ppl', weeks: 10, status: {} };
	for (let week = 1; week <= 2; week++)
		for (let day = 1; day <= 4; day++) app.cycle.status[cellKey(week, day)] = 'done';
	app.cycle.status['2-4'] = 'skipped';
	app.cycle.status['3-1'] = 'done';
	app.cycle.status['3-3'] = 'skipped';
	if (name !== 'progress') return;
	openDay(3, 2);
	const [bench, incline, lateral] = app.session!.slots;
	const sets: [Slot, number, string, string][] = [
		[bench, 0, '80', '8'],
		[bench, 1, '80', '8'],
		[bench, 2, '80', '7'],
		[incline, 0, '26', '12'],
		[lateral, 0, '7.5', '15']
	];
	for (const [slot, index, weight, reps] of sets) {
		type(slot, index, 'weight', weight);
		type(slot, index, 'reps', reps);
		logSet(slot, index);
	}
}

seed('mid');
