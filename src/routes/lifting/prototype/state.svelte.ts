/* eslint-disable local/no-comments -- the PROTOTYPE marker of a throwaway module */
// PROTOTYPE (throwaway, never merged). Programs and Exercises are on the Device (see store.ts).
// The Cycle, the Lifting Session and History are in memory only.
// Question: how does the Owner log a Lifting Session? Round 5: one version. See issue #14.
// All logic lives here, so that the components only do layout.
import { SvelteMap } from 'svelte/reactivity';
import { programSources } from '#lib/programs/sources.js';
import { closeSnackbar, showSnackbar } from '#lib/snackbar/snackbar.svelte.js';
import { putSeeds, readDevice, watchDevice, writeRx } from './store.js';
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

// 'ended' and 'last' are for the slice 4 gap images: a Cycle that ended by itself, and one with
// only its last Workout Day left.
export type Seed = 'none' | 'mid' | 'progress' | 'ended' | 'last';
export type CellState = 'done' | 'skipped' | 'next' | 'upcoming';

export interface Cycle {
	programId: string;
	weeks: number;
	status: Record<string, 'done' | 'skipped'>;
	// A Workout Day that is Done or Skipped, as it was then.
	copies: Record<string, Day>;
}

export interface Finished {
	programId: string;
	weeks: number;
	done: number;
	total: number;
}

function summaryOf(cycle: Cycle): Finished {
	const { programId, weeks, status } = cycle;
	const done = Object.values(status).filter((value) => value === 'done').length;
	return { programId, weeks, done, total: weeks * programOf(programId)!.perWeek };
}

export interface Logged extends Value {
	exerciseId: string;
	timed: boolean;
}

type Range = Pick<Rx, 'from' | 'to'>;

export interface Slot {
	id: string;
	rx: Rx;
	// The Prescription this slot was made from.
	planned: Rx;
	logged: (Logged | undefined)[];
	note: string;
	// What a Swap put away, by Exercise: notes, logged Sets and Program notes.
	kept: Record<string, string>;
	parked: Record<string, Parked>;
	programNotes: Record<string, string>;
	// The range last used for each kind: reps or seconds.
	ranges: { reps?: Range; seconds?: Range };
}

export interface Parked {
	from: number;
	to: number;
	logged: (Logged | undefined)[];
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

const noSessions = (): Record<string, Session> => ({});

export const app = $state({
	ready: false,
	seed: 'mid',
	exercises: exercises(),
	programs: programs(),
	history: past(),
	exerciseNotes: exerciseNotes(),
	cycle: undefined as Cycle | undefined,
	finished: undefined as Finished | undefined,
	session: undefined as Session | undefined,
	editing: undefined as string | undefined,
	invalid: undefined as { key: string; weight: boolean; reps: boolean } | undefined,
	homeScroll: 0,
	// The Lifting Sessions that were left before their first Set, by Cycle Week and Workout Day.
	unlogged: noSessions(),
	homeWeek: undefined as number | undefined,
	viewing: undefined as { week: number; day: number } | undefined
});

const drafts = new SvelteMap<string, Draft>();

export const exerciseOf = (id: string) => app.exercises.find((exercise) => exercise.id === id)!;
export const programOf = (id: string): Program | undefined =>
	app.programs.find((program) => program.id === id);
export const cycleProgram = () => programOf(app.cycle?.programId ?? '');
export const startablePrograms = () =>
	app.programs.filter((program) => !program.archived && program.days.some((day) => day.rx.length));

programSources.isCycleRunning = programSources.hasLoggedData = (id) => app.cycle?.programId === id;

async function refresh(): Promise<void> {
	const turn = ++reads;
	const device = await readDevice();
	if (turn !== reads) return;
	app.programs = device.programs;
	const found = new Set(device.exercises.map((exercise) => exercise.id));
	app.exercises = [
		...device.exercises,
		...app.exercises.filter((exercise) => !found.has(exercise.id))
	];
}
let reads = 0;
export const keyOf = (slot: Slot, index: number) => `${slot.id}:${index}`;
const cellKey = (week: number, day: number) => `${week}-${day}`;

export function dayAt(week: number, day: number, program = cycleProgram()!): Day {
	return program.days[((week - 1) * program.perWeek + day - 1) % program.days.length];
}

const copyOf = (day: Day): Day => ({
	id: day.id,
	name: day.name,
	rx: day.rx.map((rx) => ({ ...rx }))
});

// What Home and the Workout Day page show: the Lifting Session in progress, the copy of a past
// Workout Day, or the Workout Day as Start would open it, with a Swap kept from before the first Set.
export function shownDay(week: number, day: number): Day {
	const running = inProgress();
	if (running?.week === week && running.day === day)
		return { id: running.dayId, name: running.name, rx: running.slots.map((slot) => slot.rx) };
	const copy = app.cycle?.copies[cellKey(week, day)];
	if (copy) return copy;
	const planned = dayAt(week, day);
	const left = app.unlogged[cellKey(week, day)];
	if (left?.dayId !== planned.id) return planned;
	return { ...planned, rx: planned.rx.map((rx) => reopened(left, rx).rx) };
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
	app.homeWeek = app.finished = undefined;
	app.cycle = { programId, weeks, status: {}, copies: {} };
	app.session = undefined;
	app.unlogged = noSessions();
}

const anyLogged = (slot: Slot) => slot.logged.some(Boolean) || Object.keys(slot.parked).length > 0;

export const inProgress = () => (app.session?.slots.some(anyLogged) ? app.session : undefined);

function newSlot(rx: Rx): Slot {
	return {
		id: rx.id,
		rx: { ...rx },
		planned: { ...rx },
		logged: [],
		note: '',
		kept: {},
		parked: {},
		programNotes: {},
		ranges: {}
	};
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
	const left = app.unlogged[cellKey(week, day)];
	if (left?.dayId === planned.id) {
		app.session = left;
		app.session.slots = planned.rx.map((rx) => reopened(left, rx));
		return true;
	}
	app.session = {
		week,
		day,
		dayId: planned.id,
		name: planned.name,
		slots: planned.rx.map(newSlot)
	};
	// Seed data: one Exercise has every kind of note.
	if (week === 3 && day === 2) app.session.slots[0].note = 'Left shoulder feels tight.';
	return true;
}

// A Prescription that changed in the meantime starts again, but keeps its notes.
function reopened(left: Session, rx: Rx): Slot {
	const old = left.slots.find((slot) => slot.id === rx.id);
	if (!old) return newSlot(rx);
	if (JSON.stringify(old.planned) === JSON.stringify(rx)) return old;
	const fresh = newSlot(rx);
	const notes = { ...old.kept, [old.rx.exerciseId]: old.note };
	const { [rx.exerciseId]: note = '', ...kept } = notes;
	return { ...fresh, note, kept };
}

export function leaveSession(): void {
	app.editing = app.invalid = undefined;
	const session = app.session;
	if (!session || inProgress()) return;
	app.unlogged[cellKey(session.week, session.day)] = session;
	app.session = undefined;
}

export function skipDay(week: number, day: number): void {
	const cycle = app.cycle;
	if (!cycle) return;
	const key = cellKey(week, day);
	const { name } = dayAt(week, day);
	app.homeWeek = undefined;
	const left = app.unlogged[key];
	delete app.unlogged[key];
	cycle.copies[key] = copyOf($state.snapshot(dayAt(week, day)));
	cycle.status[key] = 'skipped';
	const ended = !nextCell();
	if (ended) {
		app.finished = summaryOf(cycle);
		app.cycle = undefined;
	}
	offerUndo(`${name} skipped`, () => {
		if (ended) {
			app.cycle ??= cycle;
			app.finished = undefined;
		}
		if (cycle.status[key] !== 'skipped') return;
		delete cycle.status[key];
		delete cycle.copies[key];
		if (left) app.unlogged[key] = left;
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
	const wrong = timed ? 'Use whole seconds.' : 'Whole or half only.';
	const bad = Number(typed) > 0 ? wrong : 'Use 1 or more.';
	return {
		weight: invalid.weight ? 'Enter a number.' : undefined,
		reps: invalid.reps ? (typed ? bad : `Enter the ${unit}.`) : undefined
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

function lastEntry(slot: Slot): Past | undefined {
	const { exerciseId, from, to } = slot.rx;
	const mine = app.history.filter((entry) => entry.exerciseId === exerciseId);
	const exact = mine.findLast((entry) => !entry.free && entry.from === from && entry.to === to);
	return exact ?? mine.at(-1);
}

export const lastSets = (slot: Slot): Value[] => lastEntry(slot)?.sets ?? [];

export const lastNote = (slot: Slot): string | undefined => lastEntry(slot)?.note;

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
		const { exerciseId, from, to } = slot.rx;
		const all = { ...slot.parked, [exerciseId]: { from, to, logged: slot.logged } };
		for (const [id, entry] of Object.entries(all)) {
			const sets = entry.logged.filter((set) => set !== undefined);
			if (!sets.length) continue;
			const note = (id === exerciseId ? slot.note : slot.kept[id]) || undefined;
			app.history.push({ exerciseId: id, from: entry.from, to: entry.to, sets, note });
		}
	}
	const cycle = app.cycle!;
	const cell = cellKey(session.week, session.day);
	const rx = session.slots.map((slot) => $state.snapshot(slot.rx));
	cycle.copies[cell] = { id: session.dayId, name: session.name, rx };
	cycle.status[cell] = 'done';
	delete app.unlogged[cell];
	app.session = undefined;
	app.editing = undefined;
	app.homeWeek = undefined;
	if (!nextCell()) {
		app.finished = summaryOf(cycle);
		app.cycle = undefined;
	}
}

// The range an Exercise of this kind starts with in the slot.
export function rangeFor(slot: Slot, timed: boolean): Range {
	const { exerciseId, from, to } = slot.rx;
	if (exerciseOf(exerciseId).timed === timed) return { from, to };
	return (
		slot.ranges[timed ? 'seconds' : 'reps'] ?? (timed ? { from: 30, to: 45 } : { from: 8, to: 12 })
	);
}

// Puts the Sets and notes of the slot's Exercise away, and takes out those of the other one.
function exchange(slot: Slot, exerciseId: string): void {
	const { exerciseId: old, from, to, note } = slot.rx;
	if (slot.logged.some(Boolean)) slot.parked[old] = { from, to, logged: slot.logged };
	if (slot.note) slot.kept[old] = slot.note;
	slot.programNotes[old] = note;
	const { timed } = exerciseOf(exerciseId);
	const range = rangeFor(slot, timed);
	slot.ranges[exerciseOf(old).timed ? 'seconds' : 'reps'] = { from, to };
	Object.assign(slot.rx, range);
	slot.logged = slot.parked[exerciseId]?.logged ?? [];
	slot.note = slot.kept[exerciseId] ?? '';
	slot.rx.note = slot.programNotes[exerciseId] ?? '';
	slot.rx.exerciseId = exerciseId;
	delete slot.parked[exerciseId];
	delete slot.kept[exerciseId];
}

export function swap(slot: Slot, exerciseId: string, update?: Omit<Rx, 'id' | 'exerciseId'>): void {
	const session = app.session!;
	const before = $state.snapshot(slot.rx);
	const typed = [...drafts].filter(([key]) => key.startsWith(`${slot.id}:`));
	const plannedRx = () =>
		cycleProgram()
			?.days.find((day) => day.id === session.dayId)
			?.rx.find((rx) => rx.id === slot.id);
	const planned = update ? plannedRx() : undefined;
	const plannedBefore = planned && $state.snapshot(planned);
	const madeFrom = $state.snapshot(slot.planned);
	for (const [key] of typed) drafts.delete(key);
	exchange(slot, exerciseId);
	if (planned) {
		Object.assign(planned, update, { exerciseId });
		void writeRx(slot.id, planned);
		Object.assign(slot.rx, update);
		slot.planned = { ...$state.snapshot(planned) };
	}
	offerUndo(`Swapped to ${exerciseOf(exerciseId).name}`, () => {
		if (plannedBefore) {
			Object.assign(plannedRx() ?? {}, plannedBefore);
			void writeRx(slot.id, plannedBefore);
		}
		const cell = cellKey(session.week, session.day);
		if (app.session !== session && app.unlogged[cell] !== session) {
			const shown =
				app.session?.dayId === session.dayId &&
				app.session.slots.find((other) => other.id === slot.id);
			if (plannedBefore && shown) shown.rx = { ...plannedBefore };
			return;
		}
		exchange(slot, before.exerciseId);
		slot.rx = { ...before };
		slot.planned = { ...madeFrom };
		for (const [key, draft] of typed)
			if (!slot.logged[Number(key.split(':')[1])]) drafts.set(key, draft);
	});
}

export async function seed(name: Seed, reset = true): Promise<void> {
	app.seed = name;
	await putSeeds(reset);
	await refresh();
	app.history = past();
	app.exerciseNotes = exerciseNotes();
	app.session = undefined;
	app.editing = app.invalid = undefined;
	app.homeScroll = 0;
	app.unlogged = noSessions();
	app.homeWeek = app.viewing = undefined;
	drafts.clear();
	closeSnackbar();
	if (name === 'none') {
		app.cycle = undefined;
		return;
	}
	app.cycle = app.finished = undefined;
	if (!startablePrograms().some((program) => program.id === 'ppl')) return;
	app.cycle = { programId: 'ppl', weeks: 10, status: {}, copies: {} };
	if (name === 'ended' || name === 'last') {
		const { status } = app.cycle;
		for (let week = 1; week <= 10; week++)
			for (let day = 1; day <= 4; day++) status[cellKey(week, day)] = 'done';
		status['2-4'] = status['6-3'] = 'skipped';
		if (name === 'last') delete status['10-4'];
		else {
			app.finished = summaryOf(app.cycle);
			app.cycle = undefined;
		}
		return;
	}
	for (let week = 1; week <= 2; week++)
		for (let day = 1; day <= 4; day++) app.cycle.status[cellKey(week, day)] = 'done';
	app.cycle.status['2-4'] = 'skipped';
	app.cycle.status['3-1'] = 'done';
	app.cycle.status['3-3'] = 'skipped';
	for (const cell of Object.keys(app.cycle.status)) {
		const [week, day] = cell.split('-').map(Number);
		app.cycle.copies[cell] = copyOf($state.snapshot(dayAt(week, day)));
	}
	if (name !== 'progress') return;
	openDay(3, 2);
	const [bench, , incline, lateral] = app.session!.slots;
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

async function boot(): Promise<void> {
	const [loaded] = performance.getEntriesByType('navigation');
	const asked = new URL(loaded.name).searchParams.get('seed');
	const known = ['none', 'mid', 'progress', 'ended', 'last'].includes(asked ?? '');
	await seed(known ? (asked as Seed) : 'mid', known);
	app.ready = true;
	await watchDevice(() => void refresh());
}

export const booted = boot();
