import { PRESCRIPTION_COPY, SET } from '../training/records.js';
import type { LoggingPage, LoggingPlace } from '../training/training.js';
import {
	cycleDayPlace,
	givenRotation,
	givenRunningCycle,
	holds,
	openCycleDay,
	runningCycle,
	startCycle,
	type TrainingWorld
} from './training-world.js';

export interface LoggingWorld extends TrainingWorld {
	loggingDay: number;
	redo?: LoggingPlace;
	leave: () => void;
}

export async function givenLoggingPage(world: LoggingWorld, name: string, exercises: string[]) {
	await givenRotation(world, 'Push Pull Legs');
	await holds(world, name, exercises);
	const started = await startCycle(world, 'Push Pull Legs', 10);
	if (!started.ok) throw new Error(`could not start a Cycle: ${started.problem}`);
	const { weeks, currentWeek } = await runningCycle(world);
	const day = weeks[currentWeek - 1].find((one) => one.name === name);
	if (!day) throw new Error(`Cycle Week ${currentWeek} has no ${name}`);
	await openLogging(world, day.day);
}

export async function openLogging(world: LoggingWorld, day: number) {
	world.loggingDay = day;
	world.redo = undefined;
	await showLogging(world);
}

export async function openRedo(world: LoggingWorld, day: number, week?: number) {
	const { redoOf, canRedo } = await openCycleDay(world, day, week);
	if (!canRedo) throw new Error(`Cycle Day ${day} offers no redo`);
	world.loggingDay = day;
	world.redo = { ...(await cycleDayPlace(world, day, week)), redoOf };
	await showLogging(world);
}

export async function loggingPlace(world: LoggingWorld): Promise<LoggingPlace> {
	return world.redo ?? cycleDayPlace(world, world.loggingDay);
}

async function showLogging(world: LoggingWorld) {
	const page = world.training.logging(await loggingPlace(world)).live();
	await new Promise<void>((resolve) => {
		const stop = page.subscribe((shown) => shown !== undefined && resolve());
		world.leave = stop;
	});
}

export async function loggingPage(world: LoggingWorld): Promise<LoggingPage> {
	const place = await loggingPlace(world);
	const page = await world.training.logging(place).read();
	if (!page) throw new Error(`Cycle Day ${world.loggingDay} can't be logged`);
	return page;
}

export async function boxesOf(world: LoggingWorld, exercise?: string) {
	const { exercises } = await loggingPage(world);
	const found = exercise ? exercises.find((one) => one.exercise === exercise) : exercises[0];
	if (!found) throw new Error(`the logging page does not show ${exercise}`);
	return found.boxes;
}

export interface TypedSet {
	exercise: string;
	number: number;
	weight?: string;
	count?: string;
}

export const NOTHING_SHOWN = { sessionId: undefined, shown: undefined };

export async function setPlace(world: LoggingWorld, exercise: string, number: number) {
	const { exercises, sessionId } = await loggingPage(world);
	const planned = exercises.find((one) => one.exercise === exercise);
	if (!planned) throw new Error(`Cycle Day ${world.loggingDay} does not hold ${exercise}`);
	const box = planned.boxes.find((one) => one.number === number);
	return (
		box?.place ?? {
			...NOTHING_SHOWN,
			sessionId,
			prescriptionId: planned.id,
			exerciseId: planned.exerciseId,
			number
		}
	);
}

export async function logSet(
	world: LoggingWorld,
	{ exercise, number, weight = '20', count = '12' }: TypedSet
) {
	const place = await loggingPlace(world);
	world.result = await world.training.log(place, {
		...(await setPlace(world, exercise, number)),
		weight,
		count
	});
	return world.result as Awaited<ReturnType<typeof world.training.log>>;
}

export async function inProgress(world: LoggingWorld): Promise<string[]> {
	const { inProgress } = await runningCycle(world);
	return inProgress ? [inProgress.name] : [];
}

export async function mustLog(world: LoggingWorld, set: TypedSet) {
	const logged = await logSet(world, set);
	if (!logged.ok)
		throw new Error(`could not log Set ${set.number} of ${set.exercise}: ${logged.problem}`);
}

export async function clearAsOlderApp(world: LoggingWorld, exercise: string, number: number) {
	const { sessionId, prescriptionId, exerciseId } = await setPlace(world, exercise, number);
	const copies = new Set(
		(await world.store.read(PRESCRIPTION_COPY.name))
			.filter(
				(copy) =>
					copy.parentId === sessionId &&
					copy.prescriptionId === prescriptionId &&
					copy.exerciseId === exerciseId
			)
			.map((copy) => copy.id)
	);
	const ids = (await world.store.read(SET.name))
		.filter((set) => copies.has(String(set.prescriptionCopyId)) && set.number === number)
		.sort((a, b) => Number(b.savedAt) - Number(a.savedAt))
		.map((set) => set.id);
	if (!ids.length) throw new Error(`Set ${number} of ${exercise} is not logged`);
	await world.store.removeMany(ids.map((id) => ({ recordType: SET.name, id })));
	world.undo = async () => {
		await world.store.writeMany(
			ids.map((id) => ({ recordType: SET.name, id, fields: { deleted: false } }))
		);
		return { ok: true };
	};
}

export async function givenInProgress(world: LoggingWorld, name: string, day?: number) {
	await givenRunningCycle(world, 'Push Pull Legs');
	const { weeks } = await runningCycle(world);
	const found = weeks[0].find((one) => one.name === name && one.day === (day ?? one.day));
	if (!found) throw new Error(`Cycle Week 1 has no ${name} on Cycle Day ${day}`);
	await openLogging(world, found.day);
	await mustLog(world, { exercise: 'Cable Fly', number: 1 });
}

export async function finish(world: LoggingWorld) {
	const place = await loggingPlace(world);
	const shown = await world.training.logging(place).read();
	world.result = await world.training.finish(place, shown?.sessionId);
	return world.result as Awaited<ReturnType<typeof world.training.finish>>;
}

export async function mustFinish(world: LoggingWorld) {
	const finished = await finish(world);
	if (!finished.ok) throw new Error(`could not finish: ${finished.problem}`);
}

export async function logAll(world: LoggingWorld) {
	for (const { exercise, boxes } of (await loggingPage(world)).exercises)
		for (const { number } of boxes) await mustLog(world, { exercise, number });
}

export async function givenDone(world: LoggingWorld, day: number, name: string) {
	await openLogging(world, day);
	const page = await loggingPage(world);
	if (page.name !== name) throw new Error(`Cycle Day ${day} is ${page.name}, not ${name}`);
	await mustLog(world, { exercise: page.exercises[0].exercise, number: 1 });
	await mustFinish(world);
}
