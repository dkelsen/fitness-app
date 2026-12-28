import type { LoggingPage } from '../training/training.js';
import {
	cycleDayPlace,
	givenRotation,
	holds,
	openCycleDay,
	runningCycle,
	startCycle,
	type TrainingWorld
} from './training-world.js';

export interface LoggingWorld extends TrainingWorld {
	loggingDay: number;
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
	const page = world.training.logging(await cycleDayPlace(world, day)).live();
	await new Promise<void>((resolve) => {
		const stop = page.subscribe((shown) => shown !== undefined && resolve());
		world.leave = stop;
	});
}

export async function loggingPage(world: LoggingWorld): Promise<LoggingPage> {
	const place = await cycleDayPlace(world, world.loggingDay);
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

export async function logSet(
	world: LoggingWorld,
	{ exercise, number, weight = '20', count = '12' }: TypedSet
) {
	const place = await cycleDayPlace(world, world.loggingDay);
	const shown = await openCycleDay(world, world.loggingDay);
	const planned = shown.exercises.find((one) => one.exercise === exercise);
	if (!planned) throw new Error(`Cycle Day ${world.loggingDay} does not hold ${exercise}`);
	world.action = 'step';
	world.result = await world.training.log(place, {
		plannedId: planned.id,
		number,
		weight,
		count
	});
	return world.result as Awaited<ReturnType<typeof world.training.log>>;
}

export async function resumable(world: LoggingWorld): Promise<string[]> {
	const { weeks } = await runningCycle(world);
	return weeks
		.flat()
		.filter((day) => day.start === 'Resume')
		.map((day) => day.name);
}
