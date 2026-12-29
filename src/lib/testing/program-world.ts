import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { deviceSafetyRules } from '#lib/device-records.js';
import { EXERCISE, exerciseLibrary } from '#lib/exercises/exercises.js';
import {
	PRESCRIPTION,
	PROGRAM,
	WORKOUT_DAY,
	programLibrary,
	workoutDayMenu,
	type Prescription,
	type Program,
	type ProgramDraft,
	type ProgramLibrary,
	type ProgramSources
} from '#lib/programs/programs.js';
import {
	CYCLE,
	LIFTING_SESSION,
	PLANNED_EXERCISE,
	SET,
	SKIPPED_CYCLE_DAY
} from '#lib/training/records.js';
import { exerciseSources } from '#lib/training/sources.js';
import type { Change } from '#lib/sync/protocol.js';
import { openStore, type RecordWrite, type Store } from '#lib/sync/store.js';
import { changeLog, changesSince } from './change-log.js';
import { TEST_EXERCISES } from './exercise-catalogue.js';
import { alias, at, sharedSyncWorld, type Device, type ExerciseWorld } from './exercise-world.js';

export const PROGRAM_RECORD_TYPES = [
	{ ...EXERCISE, starting: TEST_EXERCISES },
	PROGRAM,
	WORKOUT_DAY,
	PRESCRIPTION,
	CYCLE,
	SKIPPED_CYCLE_DAY,
	PLANNED_EXERCISE,
	LIFTING_SESSION,
	SET
];

export interface ProgramDevice extends Device {
	programs: ProgramLibrary;
	loggedPrograms: Set<string>;
	written: RecordWrite[];
	setTime: (time: string) => void;
}

export interface ProgramWorld extends ExerciseWorld {
	programs: ProgramLibrary;
	loggedPrograms: Set<string>;
	cycles: Set<string>;
	changesBefore: Change[];
	devices: Record<string, ProgramDevice>;
	restoreStorage?: () => void;
	undo: () => Promise<unknown>;
}

const offline = () => Promise.reject(new Error('offline'));

export function sourcesOf(logged: Set<string>, cycles = new Set<string>()) {
	return {
		loggedProgramIds: () => Promise.resolve(logged),
		runningPrograms: () => Promise.resolve(new Map([...cycles].map((id) => [id, undefined])))
	};
}

export function counting(store: Store, written: RecordWrite[]): Store {
	return {
		...store,
		write: (recordType, id, fields) => {
			written.push({ recordType, id, fields });
			return store.write(recordType, id, fields);
		},
		writeMany: (writes, removed) => {
			written.push(...writes);
			return store.writeMany(writes, removed);
		},
		remove: (recordType, id) => {
			written.push({ recordType, id, fields: { deleted: true } });
			return store.remove(recordType, id);
		},
		removeMany: (records) => {
			written.push(...records.map((record) => ({ ...record, fields: { deleted: true } })));
			return store.removeMany(records);
		}
	};
}

export function isProgramWorld(world: object): world is ProgramWorld {
	const { programs, devices = {} } = world as Partial<ProgramWorld>;
	return programs !== undefined || Object.values(devices).some((device) => 'programs' in device);
}

export async function openPrograms(
	world: ProgramWorld,
	real: { sources?: ProgramSources; now?: () => number; indexedDB?: IDBFactory } = {}
): Promise<ProgramLibrary> {
	world.loggedPrograms ??= new Set();
	world.cycles ??= new Set();
	world.ids ??= new Map();
	world.indexedDB = real.indexedDB ?? new IDBFactory();
	const sources = real.sources ?? sourcesOf(world.loggedPrograms, world.cycles);
	world.store = await openStore({
		indexedDB: world.indexedDB,
		IDBKeyRange,
		recordTypes: PROGRAM_RECORD_TYPES,
		fetch: offline,
		now: real.now,
		safetyRules: deviceSafetyRules(sources)
	});
	world.programs = programLibrary(world.store);
	world.exercises = exerciseLibrary(world.store, exerciseSources(world.store));
	return world.programs;
}

export async function programs(world: ProgramWorld): Promise<ProgramLibrary> {
	return world.programs ?? (await openPrograms(world));
}

export async function createProgram(
	world: ProgramWorld,
	name: string,
	perWeek: number | undefined
) {
	world.action = 'create';
	world.result = await (await programs(world)).create({ name, perWeek });
	const result = world.result as Awaited<ReturnType<ProgramLibrary['create']>>;
	if (result.ok) world.ids.set(name, result.id);
	return result;
}

export async function givenProgram(world: ProgramWorld, name: string, perWeek = 4) {
	const result = await createProgram(world, name, perWeek);
	if (!result.ok) throw new Error(`could not create the Program ${name}: ${result.problem}`);
	return result.id;
}

export async function programNamed(world: ProgramWorld, name: string): Promise<Program> {
	const shown = (await world.programs.list()).find((program) => program.name === name);
	if (!shown) throw new Error(`no Program is shown as ${name}`);
	return shown;
}

export async function idOfProgram(world: ProgramWorld, name: string): Promise<string> {
	return world.ids.get(name) ?? (await programNamed(world, name)).id;
}

export async function programsList(world: ProgramWorld): Promise<string[]> {
	const all = await world.programs.list();
	const archived = all.filter((program) => program.archived).length;
	return [
		...all.filter((program) => !program.archived).map((program) => program.name),
		...(archived ? [`Archived ${archived}`] : [])
	];
}

export async function archiveProgram(world: ProgramWorld, name: string) {
	const id = await idOfProgram(world, name);
	world.loggedPrograms.add(id);
	const archived = await world.programs.archive(id);
	if (!archived.ok) throw new Error(`could not archive ${name}: ${archived.problem}`);
}

const COMMANDS = { deletes: 'delete', archives: 'archive', restores: 'restore' } as const;

export async function programCommand(
	world: ProgramWorld,
	command: keyof typeof COMMANDS,
	name: string
) {
	if (command === 'deletes' && (await findWorkoutDayOrPrescription(world, name)))
		return deleteNamed(world, name);
	if (!(await isProgramName(world, name))) return exerciseCommand(world, command, name);
	const id = await idOfProgram(world, name);
	const action = COMMANDS[command];
	const library = world.programs;
	const run = {
		delete: (program: string) => library.remove(program),
		archive: (program: string) => library.archive(program),
		restore: (program: string) => library.restore(program)
	};
	world.action = action;
	world.result = await run[action](id);
	if (action !== 'restore') world.undo = () => library.restore(id);
}

export async function programOffers(world: ProgramWorld, name: string) {
	if (!(await isProgramName(world, name)))
		return world.exercises.actionFor(await exerciseNamed(world, name));
	return world.programs.actionFor(await programNamed(world, name));
}

async function isProgramName(world: ProgramWorld, name: string): Promise<boolean> {
	if (world.ids?.has(name)) return true;
	return (await world.programs.list()).some((program) => program.name === name);
}

export async function exerciseNamed(world: ProgramWorld, name: string) {
	const shown = (await world.exercises.list()).find((exercise) => exercise.name === name);
	if (!shown) throw new Error(`no Exercise is shown as ${name}`);
	return shown;
}

const EXERCISE_COMMANDS = { deletes: 'remove', archives: 'archive', restores: 'restore' } as const;

async function exerciseCommand(world: ProgramWorld, command: keyof typeof COMMANDS, name: string) {
	const { id } = await exerciseNamed(world, name);
	world.action = COMMANDS[command];
	world.result = await world.exercises[EXERCISE_COMMANDS[command]](id);
}

export async function keepChangeLog(world: ProgramWorld) {
	world.changesBefore = await changeLog(world.indexedDB);
}

export async function changesWritten(world: ProgramWorld) {
	return changesSince(world.indexedDB, world.changesBefore);
}

export async function programDevice(world: ProgramWorld, name: string, time: string) {
	const loggedPrograms = new Set<string>();
	const sources = sourcesOf(loggedPrograms);
	const clock = { time };
	const written: RecordWrite[] = [];
	const store: Store = await (
		await sharedSyncWorld()
	).device({
		now: () => at(clock.time),
		recordTypes: PROGRAM_RECORD_TYPES,
		safetyRules: deviceSafetyRules(sources)
	});
	world.devices ??= {};
	world.devices[name] = {
		store,
		exercises: exerciseLibrary(store, exerciseSources(store)),
		programs: programLibrary(counting(store, written)),
		loggedPrograms,
		referred: new Set(),
		added: '',
		written,
		setTime: (later) => {
			clock.time = later;
		}
	};
	return world.devices[name];
}

export async function createOn(world: ProgramWorld, device: ProgramDevice, name: string) {
	const draft: ProgramDraft = { name: alias(world, name), perWeek: 4 };
	const created = await device.programs.create(draft);
	if (!created.ok) throw new Error(`could not create ${name}: ${created.problem}`);
	world.ids ??= new Map();
	world.ids.set(draft.name, created.id);
	device.added = created.id;
	return created.id;
}

export async function serverChanges(where: string, params: unknown[]): Promise<number> {
	const [{ count }] = await (
		await sharedSyncWorld()
	).sql<{ count: number }>(`select count(*)::int as count from change_log where ${where}`, params);
	return count;
}

export function shownOnDevice(
	device: Device | ProgramDevice
): Promise<{ id: string; name: string }[]> {
	return 'programs' in device ? device.programs.list() : device.exercises.list();
}

export async function renameProgram(world: ProgramWorld, on: string, shown: string, name: string) {
	const { programs } = world.devices[on];
	const program = (await programs.list()).find((listed) => listed.name === alias(world, shown));
	if (!program) throw new Error(`the ${on} shows no Program ${shown}`);
	world.action = 'rename';
	world.result = await programs.edit(program.id, {
		name: alias(world, name),
		perWeek: program.perWeek
	});
}

export async function givenWorkoutDays(
	world: ProgramWorld,
	name: string,
	days: string[],
	perWeek = 4
) {
	const id = await givenProgram(world, name, perWeek);
	const [first] = await world.programs.workoutDays(id);
	const renamed = await world.programs.renameWorkoutDay(first.id, days[0]);
	if (!renamed.ok) throw new Error(`could not rename Day 1 to ${days[0]}: ${renamed.problem}`);
	for (const day of days.slice(1)) {
		const added = await world.programs.addWorkoutDay(id, day);
		if (!added.ok) throw new Error(`could not add ${day}: ${added.problem}`);
	}
	return id;
}

export async function findWorkoutDay(world: ProgramWorld, name: string) {
	if (!world.programs) return undefined;
	for (const program of await world.programs.list()) {
		const days = await world.programs.workoutDays(program.id);
		const day = days.find((shown) => shown.name === name);
		if (day) return { program, days, day };
	}
	return undefined;
}

export async function workoutDayNamed(world: ProgramWorld, name: string) {
	const found = await findWorkoutDay(world, name);
	if (!found) throw new Error(`no Workout Day is shown as ${name}`);
	return found;
}

export async function rotation(world: ProgramWorld, name: string): Promise<string[]> {
	const { id } = await programNamed(world, name);
	return (await world.programs.workoutDays(id)).map((day) => day.name);
}

export async function addWorkoutDay(world: ProgramWorld, name: string) {
	const [program] = await world.programs.list();
	world.action = 'add';
	world.result = await world.programs.addWorkoutDay(program.id, name);
}

export async function renameWorkoutDay(world: ProgramWorld, shown: string, name: string) {
	const { day } = await workoutDayNamed(world, shown);
	world.action = 'rename';
	world.result = await world.programs.renameWorkoutDay(day.id, name);
}

export async function moveWorkoutDay(world: ProgramWorld, name: string, way: 'left' | 'right') {
	const { day } = await workoutDayNamed(world, name);
	world.action = 'edit';
	world.result = await world.programs.moveWorkoutDay(day.id, way);
}

export async function deleteWorkoutDay(world: ProgramWorld, name: string) {
	const { day } = await workoutDayNamed(world, name);
	world.action = 'delete';
	world.result = await world.programs.removeWorkoutDay(day.id);
}

export async function findPrescription(world: ProgramWorld, name: string) {
	if (!world.programs) return undefined;
	for (const program of await world.programs.list()) {
		for (const day of await world.programs.workoutDays(program.id)) {
			const held = await world.programs.prescriptions(day.id);
			const found = held.find((prescription) => prescription.exercise === name);
			if (found) return found;
		}
	}
	return undefined;
}

export async function prescriptionNamed(world: ProgramWorld, name: string) {
	const found = await findPrescription(world, name);
	if (!found) throw new Error(`no Prescription is shown for ${name}`);
	return found;
}

async function findWorkoutDayOrPrescription(world: ProgramWorld, name: string) {
	return (await findPrescription(world, name)) ?? (await findWorkoutDay(world, name));
}

export async function deletePrescription(world: ProgramWorld, prescription: Prescription) {
	world.action = 'delete';
	world.result = await world.programs.removePrescription(prescription.id);
	world.undo = () => world.programs.undoRemovePrescription(prescription);
}

export async function deleteNamed(world: ProgramWorld, name: string) {
	const prescription = await findPrescription(world, name);
	return prescription ? deletePrescription(world, prescription) : deleteWorkoutDay(world, name);
}

export async function workoutDayMenuOf(world: ProgramWorld, name: string) {
	const { program, days, day } = await workoutDayNamed(world, name);
	return workoutDayMenu(program, days, day.id);
}
