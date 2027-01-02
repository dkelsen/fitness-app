import { expect } from 'vitest';
import { mustFinish, mustLog, openLogging, openRedo, type LoggingWorld } from './logging-world.js';
import { exerciseNamed, findWorkoutDay } from './program-world.js';
import { givenRotation, openTraining, runningCycle, startCycle } from './training-world.js';
import { both, openBoth, type TwoDevicesWorld } from './two-devices-world.js';
import type { LastTimeWorld } from './last-time-world.js';
import type { ChartPeriod, ExerciseProgress, ProgressRow } from '../training/training.js';

export { both };

export type ProgressWorld = LoggingWorld &
	TwoDevicesWorld & {
		progress: ProgressRow[];
		opened: ExerciseProgress | null;
		found: ProgressRow[];
		liftedDays?: number;
		done?: (Done & { workoutDay: string })[];
		planned?: Planned;
	};

export interface Planned {
	exercise: string;
	days: (Typed & { date: string })[];
}

const ZONE = 'Europe/Amsterdam';
const DAYS = ['Day 1', 'Day 2', 'Day 3'];
const TODAY = '31 December 12:00';
const DAY_MS = 24 * 3_600_000;

export const onDay = (day: string) =>
	expect.stringMatching(new RegExp(`^\\w{3} ${day}$`)) as string;

export function dayOf(day: string): string {
	const [date, month, year = '2026'] = day.split(' ');
	const number = new Date(`${month} 1, 2026`).getMonth() + 1;
	return `${year}-${String(number).padStart(2, '0')}-${date.padStart(2, '0')}`;
}

function timeOf(moment: string): number {
	const at = moment.lastIndexOf(' ');
	return Date.parse(`${dayOf(moment.slice(0, at))}T${moment.slice(at + 1)}:00+01:00`);
}

export function daysBeforeToday(day: string): number {
	return (Date.parse(dayOf(TODAY.slice(0, -6))) - Date.parse(dayOf(day))) / DAY_MS;
}

async function givenExercise(world: LoggingWorld, name: string): Promise<string> {
	const shown = (await world.exercises.list()).find((exercise) => exercise.name === name);
	if (shown) return shown.id;
	const added = await world.exercises.add({
		name,
		primaryMuscle: 'quads',
		secondaryMuscles: [],
		timed: false
	});
	if (!added.ok) throw new Error(`could not add ${name}: ${added.problem}`);
	return added.id;
}

async function givenCycleOfDays(
	world: LoggingWorld,
	days: readonly (readonly string[])[],
	names = DAYS
) {
	await openTraining(world);
	world.time = timeOf('1 January 12:00');
	await givenRotation(world, 'Progress', names);
	for (const [at, day] of names.entries()) {
		for (const name of days[at % days.length]) await addToDay(world, day, name);
	}
	const started = await startCycle(world, 'Progress', 10);
	if (!started.ok) throw new Error(`could not start a Cycle: ${started.problem}`);
}

function givenCycleOf(world: LoggingWorld, exercises: readonly string[]) {
	return givenCycleOfDays(
		world,
		exercises.map((exercise) => [exercise])
	);
}

export interface Done extends Typed {
	exercise: string;
}

async function logsSets(world: LoggingWorld, sets: readonly Done[]) {
	for (const set of sets) await mustLog(world, { ...set, number: 1 });
}

export async function finishesDayOne(world: LoggingWorld, date: string, sets: readonly Done[]) {
	await givenCycleOfDays(world, [sets.map(({ exercise }) => exercise), ['Cable Fly']]);
	world.time = timeOf(`${date} 12:00`);
	await openLogging(world, 1);
	await logsSets(world, sets);
	await mustFinish(world);
}

export async function redoesDayOne(world: LoggingWorld, date: string, sets: readonly Done[]) {
	world.time = timeOf(`${date} 12:00`);
	await openRedo(world, 1);
	await logsSets(world, sets);
}

const WORKOUT_DAYS = ['Push', 'Full Body', 'Legs'];
const MINUTE_MS = 60_000;

export async function finishesWorkoutDay(
	world: ProgressWorld,
	date: string,
	workoutDay: string,
	sets: readonly Done[]
) {
	const done = (world.done ??= []);
	if (!done.length)
		await givenCycleOfDays(
			world,
			[[...new Set(sets.map(({ exercise }) => exercise))]],
			WORKOUT_DAYS
		);
	world.time = timeOf(`${date} 12:00`) + done.length * MINUTE_MS;
	await openLogging(world, WORKOUT_DAYS.indexOf(workoutDay) + 1);
	for (const [at, set] of sets.entries())
		await mustLog(world, {
			...set,
			count: String(set.count),
			weight: String(set.weight),
			number: at + 1
		});
	await mustFinish(world);
	done.push(...sets.map((set) => ({ ...set, workoutDay })));
}

interface Lift {
	exercise: string;
	finished: string;
	archived?: boolean;
}

export interface Typed {
	weight: string;
	count: string;
}

async function addToDay(world: LoggingWorld, day: string, exercise: string) {
	const id = await givenExercise(world, exercise);
	const found = await findWorkoutDay(world, day);
	if (!found) throw new Error(`no Workout Day is shown as ${day}`);
	const added = await world.programs.addPrescriptions(found.day, [id]);
	if (!added.ok) throw new Error(`could not add to ${day}: ${added.problem}`);
}

export async function givenNeverDone(world: LoggingWorld, exercise: string) {
	await openTraining(world);
	await givenExercise(world, exercise);
}

export async function givenLifts(world: ProgressWorld, lifts: readonly Lift[]) {
	const before = world.liftedDays ?? 0;
	if (!before) {
		await givenCycleOf(
			world,
			lifts.map(({ exercise }) => exercise)
		);
	} else {
		for (const [at, { exercise }] of lifts.entries())
			await addToDay(world, DAYS[before + at], exercise);
	}
	world.liftedDays = before + lifts.length;
	for (const [at, { exercise, finished }] of lifts.entries()) {
		world.time = timeOf(finished);
		await openLogging(world, before + at + 1);
		await mustLog(world, { exercise, number: 1 });
		await mustFinish(world);
	}
	for (const { exercise, archived } of lifts) {
		if (!archived) continue;
		const done = await world.exercises.archive((await exerciseNamed(world, exercise)).id);
		if (!done.ok) throw new Error(`could not archive ${exercise}: ${done.problem}`);
	}
}

export async function logsUnfinished(
	world: LoggingWorld,
	exercise: string,
	typed: Typed,
	moment = '31 December 10:00'
) {
	await givenCycleOf(world, [exercise]);
	world.time = timeOf(moment);
	await openLogging(world, 1);
	await mustLog(world, { exercise, number: 1, ...typed });
}

export async function finishes(world: LoggingWorld, moment: string) {
	world.time = timeOf(moment);
	await mustFinish(world);
}

export async function logsBeforeSync(
	world: ProgressWorld,
	on: string,
	exercise: string,
	typed: Typed,
	day: number,
	date: string
) {
	await openBoth(world, (phone) => givenCycleOf(phone, ['Bench Press', 'Back Squat']));
	const device: LastTimeWorld = world.devices[on];
	device.time = timeOf(`${date} 12:00`);
	await openLogging(device, day);
	await mustLog(device, { exercise, number: 1, ...typed });
}

export function progressOf(world: LoggingWorld): Promise<ProgressRow[]> {
	world.time = timeOf(TODAY);
	return world.training.progress(ZONE).read();
}

export async function exerciseProgressOf(world: LoggingWorld, name: string, period?: ChartPeriod) {
	const { id } = await exerciseNamed(world, name);
	world.time = timeOf(TODAY);
	return world.training.exerciseProgress(id, ZONE, period).read();
}

export function plansDays(world: ProgressWorld, exercise: string, dates: readonly string[]) {
	const days = dates.map((date) => ({ date, weight: '50', count: '8' }));
	world.planned = { exercise, days: [...(world.planned?.days ?? []), ...days] };
}

export function plannedDays(world: ProgressWorld): Planned {
	if (!world.planned) throw new Error('no days of a lift are given');
	return world.planned;
}

async function logsPlanned(world: ProgressWorld) {
	if (!world.planned) return;
	const { exercise, days } = world.planned;
	await givenCycleOf(world, [exercise]);
	const places = (await runningCycle(world)).weeks.flat();
	for (const [at, { date, weight, count }] of days.entries()) {
		world.time = timeOf(`${date} 12:00`);
		await openLogging(world, places[at].day);
		await mustLog(world, { exercise, number: 1, weight, count });
		await mustFinish(world);
	}
}

export async function opensProgress(world: ProgressWorld) {
	await logsPlanned(world);
	world.progress = await progressOf(world);
}
