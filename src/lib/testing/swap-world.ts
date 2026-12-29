import { catalogueId } from './exercise-catalogue.js';
import { givenCycleWith, planIn, type LastTimeWorld } from './last-time-world.js';
import { loggingPage, openLogging } from './logging-world.js';
import { cycleDayPlace } from './training-world.js';

export interface SwapWorld extends LastTimeWorld {
	swapping: string;
}

interface PlanOfToday {
	sets?: number;
	from: number;
	to: number;
}

export async function givenPlanOfToday(
	world: SwapWorld,
	exercises: readonly string[],
	plan?: PlanOfToday
) {
	await givenCycleWith(world, exercises);
	if (plan) await planIn(world, 'Push', exercises[0], plan);
	await openLogging(world, 1);
	world.swapping = exercises[0];
}

export async function swapOf(world: SwapWorld, from: string, to: string) {
	const { exercises } = await loggingPage(world);
	const planned = exercises.find((one) => one.exercise === from);
	if (!planned) throw new Error(`today's plan does not hold ${from}`);
	return { prescriptionId: planned.id, from: planned.exerciseId, to: catalogueId(to) };
}

export async function swap(world: SwapWorld, from: string, to: string) {
	const place = await cycleDayPlace(world, world.loggingDay);
	const swapped = await world.training.swap(place, await swapOf(world, from, to));
	world.action = 'swap';
	world.result = swapped;
	return swapped;
}

export async function mustSwap(world: SwapWorld, from: string, to: string) {
	const swapped = await swap(world, from, to);
	if (!swapped.ok) throw new Error(`could not swap ${from}: ${swapped.problem}`);
}
