import { catalogueId, TEST_EXERCISES } from './exercise-catalogue.js';
import { mustFinish, mustLog, openLogging, type LoggingWorld } from './logging-world.js';
import { findWorkoutDay } from './program-world.js';
import { givenRotation, openTraining, startCycle } from './training-world.js';
import { both, openBoth, type TwoDevicesWorld } from './two-devices-world.js';
import type { LastTimeWorld } from './last-time-world.js';
import type { ProgressRow } from '../training/training.js';

export { both };

export type ProgressWorld = LoggingWorld &
	TwoDevicesWorld & {
		progress: ProgressRow[];
		unfinished: string;
	};

const ZONE = 'Europe/Amsterdam';
const DAYS = ['Day 1', 'Day 2', 'Day 3'];
const TODAY = '31 December 12:00';

export function dayOf(day: string): string {
	const [date, month] = day.split(' ');
	const number = new Date(`${month} 1, 2026`).getMonth() + 1;
	return `2026-${String(number).padStart(2, '0')}-${date.padStart(2, '0')}`;
}

function timeOf(moment: string): number {
	const [date, month, time] = moment.split(' ');
	return Date.parse(`${dayOf(`${date} ${month}`)}T${time}:00+01:00`);
}

export async function exerciseNamed(world: LoggingWorld, name: string): Promise<string> {
	if (TEST_EXERCISES.some(({ fields }) => fields.name === name)) return catalogueId(name);
	const known = await world.exercises.add({
		name,
		primaryMuscle: 'quads',
		secondaryMuscles: [],
		timed: false
	});
	if (known.ok) return known.id;
	const shown = await new Promise<string | undefined>((resolve) => {
		const stop = world.exercises.live().subscribe((all) => {
			if (!all) return;
			resolve(all.find((exercise) => exercise.name === name)?.id);
			queueMicrotask(() => stop());
		});
	});
	if (!shown) throw new Error(`could not add ${name}: ${known.problem}`);
	return shown;
}

async function givenCycleOf(world: LoggingWorld, exercises: readonly string[]) {
	await openTraining(world);
	world.time = timeOf('1 January 12:00');
	await givenRotation(world, 'Progress', DAYS);
	for (const [at, day] of DAYS.entries()) {
		const id = await exerciseNamed(world, exercises[at % exercises.length]);
		const found = await findWorkoutDay(world, day);
		if (!found) throw new Error(`no Workout Day is shown as ${day}`);
		const added = await world.programs.addPrescriptions(found.day, [id]);
		if (!added.ok) throw new Error(`could not add to ${day}: ${added.problem}`);
	}
	const started = await startCycle(world, 'Progress', 10);
	if (!started.ok) throw new Error(`could not start a Cycle: ${started.problem}`);
}

interface Lift {
	exercise: string;
	finished: string;
	archived?: boolean;
}

interface Typed {
	weight: string;
	count: string;
}

export async function givenLifts(world: LoggingWorld, lifts: readonly Lift[]) {
	await givenCycleOf(
		world,
		lifts.map(({ exercise }) => exercise)
	);
	for (const [at, { exercise, finished }] of lifts.entries()) {
		world.time = timeOf(finished);
		await openLogging(world, at + 1);
		await mustLog(world, { exercise, number: 1 });
		await mustFinish(world);
	}
	for (const { exercise, archived } of lifts) {
		if (!archived) continue;
		const done = await world.exercises.archive(await exerciseNamed(world, exercise));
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

export async function opensProgress(world: ProgressWorld) {
	world.progress = await progressOf(world);
}
