import { derived, type Readable } from 'svelte/store';
import { orSaveFailed, refused, save, SAVE_FAILED, type CommandResult } from '#lib/commands.js';
import {
	ARCHIVED,
	changedNote,
	EXERCISE,
	librarySafetyRule,
	nameTaken,
	normalizeName,
	noteOf,
	sameName
} from '#lib/exercises/exercises.js';
import { finishFirst, type FinishFirst, type InProgress } from '#lib/problem/finish-first.js';
import { keyBetween } from '#lib/sync/sort-key.js';
import type {
	ReadRecords,
	RecordType,
	RecordWrite,
	SafetyRule,
	Shown,
	Store
} from '#lib/sync/store.js';
import { newId } from '#lib/sync/uuid.js';

export const PROGRAM: RecordType = {
	name: 'program',
	fields: ['name', 'perWeek', 'sortKey', 'archived']
};

export const WORKOUT_DAY: RecordType = {
	name: 'workoutDay',
	fields: ['programId', 'name', 'sortKey']
};

export const PRESCRIPTION: RecordType = {
	name: 'prescription',
	fields: ['workoutDayId', 'exerciseId', 'sets', 'from', 'to', 'note', 'sortKey', 'supersetId']
};

export const STARTING_SETS = 3;
export const STARTING_REPS = { from: 8, to: 12 };
export const STARTING_SECONDS = { from: 30, to: 45 };

export interface PlanRow {
	id: string;
	exerciseId: string;
	exercise: string;
	exerciseArchived?: boolean;
	timed: boolean;
	sets: number;
	from: number;
	to: number;
	supersetId: string;
	label: string;
}

export interface Prescription extends PlanRow {
	workoutDayId: string;
	exerciseNote?: string;
}

export interface Program {
	id: string;
	name: string;
	perWeek: number;
	archived: boolean;
	workoutDays: number;
	cycleRunning: boolean;
	inProgress?: InProgress;
	logged: boolean;
	storedName?: string;
}

export interface WorkoutDay {
	id: string;
	name: string;
	programId: string;
}

export interface PrescriptionDraft {
	sets: number | undefined;
	from: number | undefined;
	to: number | undefined;
}

export interface PrescriptionForm extends PrescriptionDraft {
	exerciseNote?: string;
}

export interface PrescriptionProblems {
	sets?: string;
	from?: string;
	to?: string;
}

export type PrescriptionAction = 'move up' | 'move down' | 'delete';
export type Updown = 'up' | 'down';

export interface PrescriptionDrag {
	readonly order: string[];
	readonly at: number;
	moveTo(at: number): void;
	drop(): Promise<CommandResult>;
	cancel(): Promise<CommandResult>;
}

export interface ProgramDraft {
	name: string;
	perWeek: number | undefined;
}

export interface DraftProblems {
	name?: string;
	perWeek?: string;
}

export interface ProgramMenuItem {
	label: string;
	run: () => unknown;
}

export type ProgramAction = 'delete' | 'archive' | 'restore';

export type WorkoutDayAction = 'rename' | 'move left' | 'move right' | 'delete';
export type WorkoutDayMenu = { action: WorkoutDayAction; disabled: boolean }[];
export type Way = 'left' | 'right';

export type CreateResult = { ok: true; id: string } | { ok: false; problem: string };
export type CopyResult = { ok: true; id: string; name: string } | { ok: false; problem: string };
export type EditResult =
	{ ok: true } | { ok: false; problem: string; problems?: PrescriptionProblems };
export type AddResult = { ok: true } | { ok: false; problem: string; deletedElsewhere?: true };

export type ProgramStore = Pick<Store, 'write' | 'writeMany' | 'remove' | 'read' | 'live'>;

export interface ProgramSources {
	loggedProgramIds: (read: ReadRecords) => Promise<ReadonlySet<string>>;
	runningPrograms: (
		read: ReadRecords,
		programs: readonly Shown[]
	) => Promise<ReadonlyMap<string, InProgress | undefined>>;
}

export { SAVE_FAILED };
export const FIRST_WORKOUT_DAY = 'Day 1';
export const MAX_PER_WEEK = 7;

export const MAX_SETS = 999;
export const MAX_REPS = 999;
export const MAX_SECONDS = 999;

export const SHAPE_LOCKED = 'End the running Cycle to change Workout Days or per week.';
export const LAST_WORKOUT_DAY = 'A Program needs at least one Workout Day.';
export const NO_NAME = 'Enter a name.';

const NOT_HERE = 'This Program is not on this Device.';
const DAY_NOT_HERE = 'This Workout Day is not on this Device.';
function noFurther(what: 'Workout Day' | 'Exercise', way: Way | Updown) {
	return `This ${what} can't move further ${way}.`;
}
const NOTHING_LOGGED = 'Nothing is logged against this Program. Delete it instead.';

function archivedProblem(name: string) {
	return `${name} is archived. Restore it to make changes.`;
}
function loggedProblem(name: string) {
	return `${name} has logged Sets. Archive it instead.`;
}
function notArchivedProblem(name: string) {
	return `${name} is not Archived.`;
}
export function alreadyInProblem(exercise: string, day: string) {
	return `${exercise} is already in ${day}.`;
}
function deletedElsewhereProblem(day: string) {
	return `${day} was deleted on another Device. Nothing was added.`;
}
function archivedExerciseProblem(name: string) {
	return `${name} is archived. Restore it to add it.`;
}
const EXERCISE_NOT_HERE = 'This Exercise is not on this Device.';
const PRESCRIPTION_NOT_HERE = 'This Prescription is not on this Device.';

const saved = { ok: true } as const;

export function daysLine(program: Program): string {
	const days = program.workoutDays;
	return `${days} Workout Day${days === 1 ? '' : 's'} · ${program.perWeek} per week`;
}

export function programCount(count: number): string {
	return `${count} Program${count === 1 ? '' : 's'}`;
}

export function factsLine(program: Program): string {
	return program.cycleRunning ? `Cycle running · ${daysLine(program)}` : daysLine(program);
}

export function canAddWorkoutDay(program: Program): boolean {
	return !program.archived && !program.cycleRunning;
}

export function nextWorkoutDayName(days: readonly WorkoutDay[]): string {
	return `Day ${days.length + 1}`;
}

export function planOf(prescription: Pick<PlanRow, 'sets' | 'from' | 'to' | 'timed'>): string {
	return `${prescription.sets} × ${rangeText(prescription)}${prescription.timed ? ' s' : ''}`;
}

export type Range = Pick<PlanRow, 'from' | 'to' | 'timed'>;

function rangeText({ from, to }: Range): string {
	return from === to ? `${from}` : `${from}–${to}`;
}

export function rangeOf(range: Range): string {
	return `${rangeText(range)} ${range.timed ? 's' : 'reps'}`;
}

function within(value: number | undefined, top: number) {
	return Number.isInteger(value) && Number(value) >= 1 && Number(value) <= top;
}

export function sameNumbers(a: PrescriptionDraft, b: PrescriptionDraft): boolean {
	return a.sets === b.sets && a.from === b.from && a.to === b.to;
}

export function prescriptionProblems(
	draft: PrescriptionDraft,
	timed: boolean
): PrescriptionProblems {
	const top = timed ? MAX_SECONDS : MAX_REPS;
	const problems: PrescriptionProblems = {};
	if (!within(draft.sets, MAX_SETS)) problems.sets = `Enter 1 to ${MAX_SETS} Sets.`;
	if (!within(draft.from, top)) problems.from = `Enter 1 to ${top}.`;
	if (!within(draft.to, top)) problems.to = `Enter 1 to ${top}.`;
	else if (!problems.from && (draft.to ?? 0) < (draft.from ?? 0))
		problems.to = `To can't be lower than From (${draft.from}).`;
	return problems;
}

export function prescriptionMenu(held: readonly Prescription[], id: string): PrescriptionAction[] {
	const at = held.findIndex((prescription) => prescription.id === id);
	const menu: PrescriptionAction[] = [];
	if (at > 0) menu.push('move up');
	if (at >= 0 && at < held.length - 1) menu.push('move down');
	menu.push('delete');
	return menu;
}

function programSafetyRule(sources: ProgramSources): SafetyRule {
	return async (records, clockOf, read) => {
		const logged = await sources.loggedProgramIds(read);
		const shown = await librarySafetyRule((id) => logged.has(id))(records, clockOf, read);
		const running = await sources.runningPrograms(read, shown);
		return shown.map((record) => ({
			...record,
			logged: logged.has(record.id),
			cycleRunning: running.has(record.id),
			inProgress: running.get(record.id)
		}));
	};
}

function markOf(record: Shown, mark: 'logged' | 'cycleRunning'): boolean {
	const value = record[mark];
	if (typeof value !== 'boolean') throw new Error('Open the store with programSafetyRules.');
	return value;
}

const workoutDaySafetyRule: SafetyRule = async (records, _clockOf, read) => {
	const programs = new Set((await read(PROGRAM.name)).map((program) => program.id));
	return records.filter((record) => programs.has(text(record.programId)));
};

const prescriptionSafetyRule: SafetyRule = async (records, clockOf, read) => {
	const days = new Set((await read(WORKOUT_DAY.name)).map((day) => day.id));
	return records
		.filter((record) => days.has(text(record.workoutDayId)))
		.map((record) => ({ ...record, placedAt: clockOf(record.id, 'sortKey') ?? '' }));
};

export function programSafetyRules(sources: ProgramSources): Record<string, SafetyRule> {
	return {
		[PROGRAM.name]: programSafetyRule(sources),
		[WORKOUT_DAY.name]: workoutDaySafetyRule,
		[PRESCRIPTION.name]: prescriptionSafetyRule
	};
}

export function draftProblems(
	draft: ProgramDraft,
	programs: readonly Program[],
	editing?: Program
): DraftProblems {
	const problems: DraftProblems = {};
	const clash = sameName(draft.name, programs, editing);
	if (!normalizeName(draft.name)) problems.name = NO_NAME;
	else if (clash) problems.name = nameTaken(clash.name);
	const { perWeek } = draft;
	if (!within(perWeek, MAX_PER_WEEK)) problems.perWeek = `Enter 1 to ${MAX_PER_WEEK} Workout Days.`;
	return problems;
}

function draftProblem(draft: ProgramDraft, programs: readonly Program[], editing?: Program) {
	const problems = draftProblems(draft, programs, editing);
	return problems.name ?? problems.perWeek;
}

function text(value: unknown) {
	return typeof value === 'string' ? value : '';
}

export function byPlace(a: Shown, b: Shown): number {
	const [keyA, keyB] = [text(a.sortKey), text(b.sortKey)];
	if (keyA !== keyB) return keyA < keyB ? -1 : 1;
	const [timeA, timeB] = [text(a.placedAt), text(b.placedAt)];
	if (timeA !== timeB) return timeA < timeB ? -1 : 1;
	return a.id < b.id ? -1 : 1;
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function number(value: unknown) {
	return typeof value === 'number' ? value : 0;
}

function heldIn(records: Shown[], workoutDayId: string): Shown[] {
	return records.filter((record) => record.workoutDayId === workoutDayId).sort(byPlace);
}

type Grouped = Pick<Shown, 'id'> & { supersetId?: unknown };

export function linkedToNext(held: readonly Grouped[], at: number): boolean {
	const id = text(held[at]?.supersetId);
	return id !== '' && id === text(held[at + 1]?.supersetId);
}

export function inSupersets<Row extends Grouped>(held: readonly Row[]): Row[][] {
	const groups: Row[][] = [];
	held.forEach((row, at) => {
		if (linkedToNext(held, at - 1)) groups.at(-1)?.push(row);
		else groups.push([row]);
	});
	return groups;
}

function supersetOf(held: readonly Grouped[], at: number): number[] {
	let first = at;
	while (linkedToNext(held, first - 1)) first -= 1;
	let last = at;
	while (linkedToNext(held, last)) last += 1;
	return Array.from({ length: last - first + 1 }, (_, step) => first + step);
}

function supersetAfterDrop(group: readonly Grouped[], above?: Grouped, below?: Grouped): string {
	const [before, after] = [text(above?.supersetId), text(below?.supersetId)];
	if (before && before === after) return before;
	const kept = [above, below].find((row) => row && group.includes(row));
	return text(kept?.supersetId);
}

function letterOf(at: number): string {
	const letter = LETTERS[at % LETTERS.length];
	return at < LETTERS.length ? letter : letterOf(Math.floor(at / LETTERS.length) - 1) + letter;
}

function labelsOf(held: readonly Grouped[]): string[] {
	const labels: string[] = [];
	let letter = -1;
	let place = 0;
	held.forEach((_, at) => {
		if (linkedToNext(held, at - 1)) place += 1;
		else [letter, place] = [letter + 1, 1];
		const grouped = linkedToNext(held, at - 1) || linkedToNext(held, at);
		const name = letterOf(letter);
		labels.push(grouped ? `${name}${place}` : name);
	});
	return labels;
}

export function planRows(records: readonly Shown[], exercises: readonly Shown[]): PlanRow[] {
	const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
	const held = [...records].sort(byPlace);
	const labels = labelsOf(held);
	return held.map((record, at) => {
		const exercise = byId.get(text(record.exerciseId));
		return {
			id: record.id,
			exerciseId: text(record.exerciseId),
			exercise: text(exercise?.name),
			exerciseArchived: exercise?.archived === true,
			timed: exercise?.timed === true,
			sets: number(record.sets),
			from: number(record.from),
			to: number(record.to),
			supersetId: text(record.supersetId),
			label: labels[at]
		};
	});
}

function prescriptionsOf(
	records: Shown[],
	exercises: Shown[],
	workoutDayId: string
): Prescription[] {
	const held = records.filter((record) => record.workoutDayId === workoutDayId);
	const noteById = new Map(exercises.map((exercise) => [exercise.id, noteOf(exercise)]));
	return planRows(held, exercises).map((row) => ({
		...row,
		workoutDayId,
		exerciseNote: noteById.get(row.exerciseId) ?? ''
	}));
}

function rotationOf(days: Shown[], programId: string): Shown[] {
	return days.filter((day) => day.programId === programId).sort(byPlace);
}

function daysOf(days: Shown[], programId: string): WorkoutDay[] {
	return rotationOf(days, programId).map((day) => ({
		id: day.id,
		name: text(day.name),
		programId
	}));
}

export interface PlannedDay {
	id: string;
	name: string;
	exercises: number;
}

export interface ProgramPlan {
	id: string;
	name: string;
	perWeek: number;
	archived: boolean;
	rotation: PlannedDay[];
}

export async function readPlans(read: ReadRecords): Promise<ProgramPlan[]> {
	const [programs, days, prescriptions] = await Promise.all([
		read(PROGRAM.name),
		read(WORKOUT_DAY.name),
		read(PRESCRIPTION.name)
	]);
	return programs.sort(byPlace).map((program) => ({
		id: program.id,
		name: text(program.name),
		perWeek: number(program.perWeek),
		archived: program.archived === true,
		rotation: rotationOf(days, program.id).map((day) => ({
			id: day.id,
			name: text(day.name),
			exercises: heldIn(prescriptions, day.id).length
		}))
	}));
}

function placingWrites(
	recordType: string,
	others: readonly Shown[],
	id: string,
	at: number,
	fields: Record<string, unknown> = {}
): RecordWrite[] {
	const keys = others.map((record) => text(record.sortKey));
	const tied = at > 0 && keys[at - 1] === keys[at];
	const first = tied ? keys.indexOf(keys[at]) : at;
	const end = tied ? keys.lastIndexOf(keys[at]) + 1 : at;
	const rekeyAbove = at - first <= end - at;
	const ids = others.map((record) => record.id);
	const rekeyed = rekeyAbove ? [...ids.slice(first, at), id] : [id, ...ids.slice(at, end)];
	let low = (rekeyAbove ? keys[first - 1] : keys[at - 1]) || undefined;
	const high = (rekeyAbove ? keys[at] : keys[end]) || undefined;
	return rekeyed.map((row) => {
		low = keyBetween(low, high);
		return { recordType, id: row, fields: { sortKey: low, ...(row === id && fields) } };
	});
}

export function copyName(name: string, programs: readonly Program[]): string {
	const named = (count: number) => `${name} (copy${count > 1 ? ` ${count}` : ''})`;
	let count = 1;
	while (sameName(named(count), programs)) count += 1;
	return named(count);
}

function copyOfDay(
	day: Shown,
	programId: string,
	sortKey: string,
	prescriptions: Shown[],
	supersets: Map<string, string>
): RecordWrite[] {
	const id = newId();
	let last: string | undefined;
	const rows = heldIn(prescriptions, day.id).map((row): RecordWrite => {
		last = keyBetween(last, undefined);
		const old = text(row.supersetId);
		if (old && !supersets.has(old)) supersets.set(old, newId());
		return {
			recordType: PRESCRIPTION.name,
			id: newId(),
			fields: {
				workoutDayId: id,
				exerciseId: text(row.exerciseId),
				sets: number(row.sets),
				from: number(row.from),
				to: number(row.to),
				sortKey: last,
				supersetId: supersets.get(old) ?? ''
			}
		};
	});
	const fields = { programId, name: text(day.name), sortKey };
	return [{ recordType: WORKOUT_DAY.name, id, fields }, ...rows];
}

export function workoutDayMenu(
	program: Program,
	days: readonly WorkoutDay[],
	id: string
): WorkoutDayMenu {
	if (program.archived) return [];
	const menu: WorkoutDayMenu = [{ action: 'rename', disabled: false }];
	if (program.cycleRunning) return menu;
	const at = days.findIndex((day) => day.id === id);
	if (at > 0) menu.push({ action: 'move left', disabled: false });
	if (at < days.length - 1) menu.push({ action: 'move right', disabled: false });
	menu.push({ action: 'delete', disabled: days.length < 2 });
	return menu;
}

export function programLibrary(store: ProgramStore) {
	function programsOf(records: Shown[], days: Shown[]): Program[] {
		const count = new Map<string, number>();
		for (const day of days)
			count.set(text(day.programId), (count.get(text(day.programId)) ?? 0) + 1);
		return [...records].sort(byPlace).map((record) => {
			const program: Program = {
				id: record.id,
				name: text(record.name),
				perWeek: typeof record.perWeek === 'number' ? record.perWeek : 0,
				archived: record.archived === true,
				workoutDays: count.get(record.id) ?? 0,
				cycleRunning: markOf(record, 'cycleRunning'),
				inProgress: record.inProgress as InProgress | undefined,
				logged: markOf(record, 'logged')
			};
			if (typeof record.storedName === 'string') program.storedName = record.storedName;
			return program;
		});
	}

	async function records() {
		return Promise.all([store.read(PROGRAM.name), store.read(WORKOUT_DAY.name)]);
	}

	async function prescriptions(workoutDayId: string): Promise<Prescription[]> {
		const [records, exercises] = await Promise.all([
			store.read(PRESCRIPTION.name),
			store.read(EXERCISE.name)
		]);
		return prescriptionsOf(records, exercises, workoutDayId);
	}

	async function list(): Promise<Program[]> {
		return programsOf(...(await records()));
	}

	async function find(id: string): Promise<Program | undefined> {
		return (await list()).find((program) => program.id === id);
	}

	type Problem = (program: Program) => string | undefined;

	const unlocked: Problem = (program) => (program.cycleRunning ? SHAPE_LOCKED : undefined);
	const notArchived: Problem = (program) =>
		program.archived ? archivedProblem(program.name) : undefined;

	async function dayInProgram(id: string, ...checks: Problem[]) {
		const all = await store.read(WORKOUT_DAY.name);
		const day = all.find((record) => record.id === id);
		const program = day && (await find(text(day.programId)));
		if (!program) return refused(DAY_NOT_HERE);
		const problem = [notArchived, ...checks].map((check) => check(program)).find(Boolean);
		if (problem) return refused(problem);
		const days = rotationOf(all, program.id);
		const at = days.findIndex((shown) => shown.id === id);
		return { ok: true, program, days, at } as const;
	}

	function clashIn(
		held: { records: Shown[]; exercises: Shown[] },
		day: { id: string; name: string },
		exerciseIds: readonly string[],
		except?: string
	) {
		const clash = prescriptionsOf(held.records, held.exercises, day.id).find(
			(prescription) => prescription.id !== except && exerciseIds.includes(prescription.exerciseId)
		);
		return clash && alreadyInProblem(clash.exercise, day.name);
	}

	async function prescriptionInDay(id: string) {
		const records = await store.read(PRESCRIPTION.name);
		const shown = records.find((record) => record.id === id);
		if (!shown) return refused(PRESCRIPTION_NOT_HERE);
		const found = await dayInProgram(text(shown.workoutDayId));
		if (!found.ok) return found;
		return { ...found, records, shown, held: heldIn(records, text(shown.workoutDayId)) } as const;
	}

	async function dropPrescription(id: string, before?: string): Promise<CommandResult> {
		const found = await prescriptionInDay(id);
		if (!found.ok) return found;
		const { held, shown } = found;
		const others = held.filter((record) => record.id !== id);
		const at = before ? others.findIndex((record) => record.id === before) : others.length;
		if (at < 0) return refused(PRESCRIPTION_NOT_HERE);
		const from = held.indexOf(shown);
		if (from === at) return saved;
		const group = supersetOf(held, from).map((row) => held[row]);
		const supersetId = supersetAfterDrop(
			group.filter((row) => row !== shown),
			others[at - 1],
			others[at]
		);
		await store.writeMany(placingWrites(PRESCRIPTION.name, others, id, at, { supersetId }));
		return saved;
	}

	async function besideEachOther(above: string, below: string) {
		const found = await prescriptionInDay(above);
		if (!found.ok) return found;
		const { records, held, shown } = found;
		if (!records.some((record) => record.id === below)) return refused(PRESCRIPTION_NOT_HERE);
		const at = held.indexOf(shown);
		return { ok: true, held, at, beside: held[at + 1]?.id === below } as const;
	}

	function writeSupersetIds(rows: readonly (readonly [Shown, string])[]) {
		return save(() =>
			store.writeMany(
				rows.map(([row, supersetId]) => ({
					recordType: PRESCRIPTION.name,
					id: row.id,
					fields: { supersetId }
				}))
			)
		);
	}

	return {
		list,
		find,

		live(): Readable<Program[] | undefined> {
			return derived(
				[store.live(PROGRAM.name), store.live(WORKOUT_DAY.name)],
				([programs, days]) => programs && days && programsOf(programs, days)
			);
		},

		async workoutDays(programId: string): Promise<WorkoutDay[]> {
			return daysOf(await store.read(WORKOUT_DAY.name), programId);
		},

		liveWorkoutDays(programId: string): Readable<WorkoutDay[] | undefined> {
			return derived(store.live(WORKOUT_DAY.name), (days) => days && daysOf(days, programId));
		},

		prescriptions,

		livePrescriptions(workoutDayId: string): Readable<Prescription[] | undefined> {
			return derived(
				[store.live(PRESCRIPTION.name), store.live(EXERCISE.name)],
				([records, exercises]) =>
					records && exercises && prescriptionsOf(records, exercises, workoutDayId)
			);
		},

		async addPrescriptions(day: WorkoutDay, exerciseIds: readonly string[]): Promise<AddResult> {
			if (!exerciseIds.length) return saved;
			const shownDay = (await store.read(WORKOUT_DAY.name)).find((shown) => shown.id === day.id);
			const program = shownDay && (await find(text(shownDay.programId)));
			if (!program)
				return { ...refused(deletedElsewhereProblem(day.name)), deletedElsewhere: true };
			if (program.archived) return refused(archivedProblem(program.name));
			const [records, exercises] = await Promise.all([
				store.read(PRESCRIPTION.name),
				store.read(EXERCISE.name)
			]);
			const clash = clashIn(
				{ records, exercises },
				{ id: day.id, name: text(shownDay.name) },
				exerciseIds
			);
			if (clash) return refused(clash);
			const known = new Map(exercises.map((exercise) => [exercise.id, exercise]));
			if (exerciseIds.some((id) => !known.has(id))) return refused(EXERCISE_NOT_HERE);
			const archived = exerciseIds
				.map((id) => known.get(id))
				.find((exercise) => exercise?.archived === true);
			if (archived) return refused(archivedExerciseProblem(text(archived.name)));
			let last =
				heldIn(records, day.id)
					.map((record) => text(record.sortKey))
					.at(-1) || undefined;
			const writes = [...new Set(exerciseIds)].map((exerciseId) => {
				const sortKey = keyBetween(last, undefined);
				last = sortKey;
				const range = known.get(exerciseId)?.timed === true ? STARTING_SECONDS : STARTING_REPS;
				return {
					recordType: PRESCRIPTION.name,
					id: newId(),
					fields: {
						workoutDayId: day.id,
						exerciseId,
						sets: STARTING_SETS,
						from: range.from,
						to: range.to,
						sortKey,
						supersetId: ''
					}
				};
			});
			return save(() => store.writeMany(writes));
		},

		editPrescription(
			id: string,
			draft: PrescriptionForm,
			opened?: Prescription
		): Promise<EditResult> {
			return orSaveFailed(async (): Promise<EditResult> => {
				const found = await prescriptionInDay(id);
				if (!found.ok) return found;
				const exercises = await store.read(EXERCISE.name);
				const exerciseOf = (id: unknown) => exercises.find((record) => record.id === id);
				const planned = exerciseOf(found.shown.exerciseId);
				const writes: RecordWrite[] = [];
				if (!opened || !sameNumbers(draft, opened)) {
					const problems = prescriptionProblems(draft, planned?.timed === true);
					const problem = problems.sets ?? problems.from ?? problems.to;
					if (problem) return { ok: false, problem, problems };
					const { sets, from, to } = draft;
					writes.push({ recordType: PRESCRIPTION.name, id, fields: { sets, from, to } });
				}
				const exercise = opened ? exerciseOf(opened.exerciseId) : planned;
				const before = opened?.exerciseNote ?? noteOf(exercise);
				const note = changedNote({ note: before }, draft.exerciseNote);
				if ('note' in note) {
					if (!exercise) return refused(EXERCISE_NOT_HERE);
					if (exercise.archived === true) return refused(ARCHIVED);
					writes.push({ recordType: EXERCISE.name, id: exercise.id, fields: note });
				}
				if (writes.length) await store.writeMany(writes);
				return saved;
			});
		},

		async joinSuperset(above: string, below: string): Promise<CommandResult> {
			const found = await besideEachOther(above, below);
			if (!found.ok) return found;
			const { held, at, beside } = found;
			if (!beside || linkedToNext(held, at)) return saved;
			const rows = [...supersetOf(held, at), ...supersetOf(held, at + 1)].map((row) => held[row]);
			const supersetId = newId();
			return writeSupersetIds(rows.map((row) => [row, supersetId] as const));
		},

		async splitSuperset(above: string, below: string): Promise<CommandResult> {
			const found = await besideEachOther(above, below);
			if (!found.ok) return found;
			const { held, at, beside } = found;
			if (!beside || !linkedToNext(held, at)) return saved;
			const rows = supersetOf(held, at).map((row) => held[row]);
			const upper = rows.slice(0, rows.indexOf(held[at]) + 1);
			const lower = rows.slice(upper.length);
			const lowerId = lower.length > 1 ? newId() : '';
			return writeSupersetIds([
				...(upper.length > 1 ? [] : upper.map((row) => [row, ''] as const)),
				...lower.map((row) => [row, lowerId] as const)
			]);
		},

		dragPrescription(held: readonly Prescription[], id: string): PrescriptionDrag {
			const others = held.map((prescription) => prescription.id).filter((other) => other !== id);
			let at = held.findIndex((prescription) => prescription.id === id);
			return {
				get order() {
					return [...others.slice(0, at), id, ...others.slice(at)];
				},
				get at() {
					return at;
				},
				moveTo(to: number) {
					at = Math.max(0, Math.min(others.length, to));
				},
				drop: () => dropPrescription(id, others[at]),
				cancel: () => Promise.resolve(saved)
			};
		},

		async movePrescription(id: string, way: Updown): Promise<CommandResult> {
			const found = await prescriptionInDay(id);
			if (!found.ok) return found;
			const { held, shown } = found;
			const at = held.indexOf(shown);
			if (at === (way === 'up' ? 0 : held.length - 1)) return refused(noFurther('Exercise', way));
			const before = way === 'up' ? held[at - 1] : held[at + 2];
			return dropPrescription(id, before?.id);
		},

		async undoRemovePrescription(prescription: Prescription): Promise<CommandResult> {
			const found = await dayInProgram(prescription.workoutDayId);
			if (!found.ok) return found;
			const [records, exercises] = await Promise.all([
				store.read(PRESCRIPTION.name),
				store.read(EXERCISE.name)
			]);
			const day = { id: prescription.workoutDayId, name: text(found.days[found.at].name) };
			const clash = clashIn(
				{ records, exercises },
				day,
				[prescription.exerciseId],
				prescription.id
			);
			if (clash) return refused(clash);
			await store.write(PRESCRIPTION.name, prescription.id, { deleted: false });
			return saved;
		},

		async removePrescription(id: string): Promise<CommandResult> {
			const found = await prescriptionInDay(id);
			if (!found.ok) return found;
			await store.remove(PRESCRIPTION.name, id);
			return saved;
		},

		async create(draft: ProgramDraft): Promise<CreateResult> {
			const [programs, days] = await records();
			const problem = draftProblem(draft, programsOf(programs, days));
			if (problem) return refused(problem);
			const last = programs
				.map((record) => text(record.sortKey))
				.sort()
				.at(-1);
			const id = newId();
			const created = await save(() =>
				store.writeMany([
					{
						recordType: PROGRAM.name,
						id,
						fields: {
							name: normalizeName(draft.name),
							perWeek: draft.perWeek,
							sortKey: keyBetween(last || undefined, undefined),
							archived: false
						}
					},
					{
						recordType: WORKOUT_DAY.name,
						id: newId(),
						fields: {
							programId: id,
							name: FIRST_WORKOUT_DAY,
							sortKey: keyBetween(undefined, undefined)
						}
					}
				])
			);
			return created.ok ? { ok: true, id } : created;
		},

		async duplicate(id: string): Promise<CopyResult> {
			const [programs, days] = await records();
			const all = programsOf(programs, days);
			const program = all.find((shown) => shown.id === id);
			if (!program) return refused(NOT_HERE);
			const own = text(programs.find((record) => record.id === id)?.sortKey) || undefined;
			const next = programs
				.map((record) => text(record.sortKey))
				.filter((key) => own === undefined || key > own)
				.sort()
				.at(0);
			const copyId = newId();
			const name = copyName(program.storedName ?? program.name, all);
			const prescriptions = await store.read(PRESCRIPTION.name);
			const supersets = new Map<string, string>();
			let dayKey: string | undefined;
			const copied = rotationOf(days, id).flatMap((day) => {
				dayKey = keyBetween(dayKey, undefined);
				return copyOfDay(day, copyId, dayKey, prescriptions, supersets);
			});
			const written = await save(() =>
				store.writeMany([
					{
						recordType: PROGRAM.name,
						id: copyId,
						fields: {
							name,
							perWeek: program.perWeek,
							sortKey: keyBetween(own, next || undefined),
							archived: false
						}
					},
					...copied
				])
			);
			return written.ok ? { ok: true, id: copyId, name } : written;
		},

		async addWorkoutDay(programId: string, name: string): Promise<CreateResult> {
			const program = await find(programId);
			if (!program) return refused(NOT_HERE);
			const problem = notArchived(program) ?? unlocked(program);
			if (problem) return refused(problem);
			if (!normalizeName(name)) return refused(NO_NAME);
			const last = rotationOf(await store.read(WORKOUT_DAY.name), programId).at(-1);
			const id = newId();
			const written = await save(() =>
				store.write(WORKOUT_DAY.name, id, {
					programId,
					name: normalizeName(name),
					sortKey: keyBetween(text(last?.sortKey) || undefined, undefined)
				})
			);
			return written.ok ? { ok: true, id } : written;
		},

		async renameWorkoutDay(id: string, name: string): Promise<CommandResult> {
			const found = await dayInProgram(id);
			if (!found.ok) return found;
			if (!normalizeName(name)) return refused(NO_NAME);
			return save(() => store.write(WORKOUT_DAY.name, id, { name: normalizeName(name) }));
		},

		async moveWorkoutDay(id: string, way: Way): Promise<CommandResult> {
			const found = await dayInProgram(id, unlocked);
			if (!found.ok) return found;
			const { days, at } = found;
			if (at === (way === 'left' ? 0 : days.length - 1))
				return refused(noFurther('Workout Day', way));
			const others = days.filter((day) => day.id !== id);
			await store.writeMany(
				placingWrites(WORKOUT_DAY.name, others, id, way === 'left' ? at - 1 : at + 1)
			);
			return saved;
		},

		async removeWorkoutDay(id: string): Promise<CommandResult> {
			const found = await dayInProgram(id, unlocked);
			if (!found.ok) return found;
			if (found.days.length < 2) return refused(LAST_WORKOUT_DAY);
			await store.remove(WORKOUT_DAY.name, id);
			return saved;
		},

		async undoRemoveWorkoutDay(day: WorkoutDay): Promise<CommandResult> {
			const program = await find(day.programId);
			if (!program) return refused(DAY_NOT_HERE);
			const problem = notArchived(program) ?? unlocked(program);
			if (problem) return refused(problem);
			await store.write(WORKOUT_DAY.name, day.id, { deleted: false });
			return saved;
		},

		async edit(id: string, draft: ProgramDraft): Promise<CommandResult> {
			const all = await list();
			const before = all.find((program) => program.id === id);
			if (!before) return refused(NOT_HERE);
			if (before.archived) return refused(archivedProblem(before.name));
			if (before.cycleRunning && draft.perWeek !== before.perWeek) return refused(SHAPE_LOCKED);
			const problem = draftProblem(draft, all, before);
			if (problem) return refused(problem);
			return save(() =>
				store.write(PROGRAM.name, id, {
					name: normalizeName(draft.name),
					perWeek: draft.perWeek
				})
			);
		},

		actionFor(program: Program): ProgramAction {
			if (program.archived) return 'restore';
			return program.logged ? 'archive' : 'delete';
		},

		async remove(id: string): Promise<CommandResult> {
			const program = await find(id);
			if (program?.archived) return refused(archivedProblem(program.name));
			if (program?.logged) return refused(loggedProblem(program.name));
			await store.remove(PROGRAM.name, id);
			return saved;
		},

		async archive(id: string): Promise<CommandResult | FinishFirst> {
			const program = await find(id);
			if (!program?.logged) return refused(NOTHING_LOGGED);
			if (program.inProgress) return finishFirst(program.inProgress, `archive ${program.name}`);
			await store.write(PROGRAM.name, id, { archived: true });
			return saved;
		},

		async undoRestore(id: string): Promise<CommandResult | FinishFirst> {
			const program = await find(id);
			if (program?.inProgress) return finishFirst(program.inProgress, `archive ${program.name}`);
			await store.write(PROGRAM.name, id, { archived: true });
			return saved;
		},

		async restore(id: string): Promise<CommandResult> {
			const program = await find(id);
			if (program && !program.archived) return refused(notArchivedProblem(program.name));
			await store.write(PROGRAM.name, id, { archived: false, deleted: false });
			return saved;
		}
	};
}

export type ProgramLibrary = ReturnType<typeof programLibrary>;
