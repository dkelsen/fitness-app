import { catalogueId } from './exercise-catalogue.js';
import { givenCycleWith, planIn, type LastTimeWorld } from './last-time-world.js';
import { rangeOf, type PrescriptionDraft } from '../programs/programs.js';
import { loggingPage, loggingPlace, openLogging } from './logging-world.js';
import { workoutDayNamed } from './program-world.js';

export interface SwapWorld extends LastTimeWorld {
	swapping: string;
	picked: string;
	savePlan: (
		world: SwapWorld,
		from: string,
		to: string,
		plan: PrescriptionDraft
	) => Promise<unknown>;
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

export async function swap(world: SwapWorld, from: string, to: string, plan?: PrescriptionDraft) {
	const place = await loggingPlace(world);
	const swapped = await world.training.swap(place, await swapOf(world, from, to), plan);
	world.action = 'swap';
	world.result = swapped;
	return swapped;
}

export async function mustSwap(
	world: SwapWorld,
	from: string,
	to: string,
	plan?: PrescriptionDraft
) {
	const swapped = await swap(world, from, to, plan);
	if (!swapped.ok) throw new Error(`could not swap ${from}: ${swapped.problem}`);
}

export async function swapAndUpdate(
	world: SwapWorld,
	from: string,
	to: string,
	plan?: PrescriptionDraft
) {
	const place = await loggingPlace(world);
	const swap = await swapOf(world, from, to);
	const update = await world.training.swapUpdate(place, swap).read();
	const draft = plan ?? (update.ok ? update.start : undefined);
	if (!draft) throw new Error(`the Workout Day of ${from} can't be updated`);
	const updated = await world.training.swapAndUpdate(place, swap, draft);
	world.action = 'swap';
	world.result = updated;
	if (updated.ok) world.undo = () => world.training.undoSwapAndUpdate(place, updated.swapped);
	return updated;
}

export async function mustUpdate(
	world: SwapWorld,
	from: string,
	to: string,
	plan?: PrescriptionDraft
) {
	const updated = await swapAndUpdate(world, from, to, plan);
	if (!updated.ok) throw new Error(`could not swap ${from}: ${updated.problem}`);
}

export async function todayAndProgram(world: SwapWorld, day: string) {
	const { exercises } = await loggingPage(world);
	const { id } = (await workoutDayNamed(world, day)).day;
	return {
		today: exercises.map(({ exercise, range, boxes }) => `${exercise} ${boxes.length} × ${range}`),
		program: (await world.programs.prescriptions(id)).map(
			(held) => `${held.exercise} ${held.sets} × ${rangeOf(held)}`
		)
	};
}
