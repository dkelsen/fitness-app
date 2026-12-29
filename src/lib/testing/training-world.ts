import type { CommandResult } from '../programs/programs.js';
import { programSources } from '../training/sources.js';
import {
	trainingLog,
	type CycleDay,
	type CycleDayPage,
	type CycleDraft,
	type StartableProgram,
	type TrainingLog
} from '../training/training.js';
import {
	findWorkoutDay,
	givenWorkoutDays,
	idOfProgram,
	openPrograms,
	workoutDayNamed,
	type ProgramWorld
} from './program-world.js';
import { catalogueId } from './exercise-catalogue.js';

export interface TrainingWorld extends ProgramWorld {
	training: TrainingLog;
	time: number;
	startable: StartableProgram[];
	cycleDays: CycleDay[];
	cycleDay: CycleDayPage;
	programNames: string[];
	undo: () => Promise<CommandResult>;
}

const ROTATIONS: Record<string, string[]> = {
	'Push Pull Legs': ['Push', 'Pull', 'Legs'],
	'Upper Lower': ['Upper', 'Lower']
};

const MONDAY = Date.parse('2030-03-18T10:00:00Z');

export async function openTraining(world: TrainingWorld): Promise<void> {
	if (world.programs) return;
	world.time = MONDAY;
	await openApp(world);
}

export async function openApp(world: TrainingWorld, indexedDB?: TrainingWorld['indexedDB']) {
	const now = () => world.time;
	await openPrograms(world, { sources: programSources, now, indexedDB });
	world.training = trainingLog(world.store, { now });
}

export async function trainingOf(world: TrainingWorld): Promise<TrainingLog> {
	await openTraining(world);
	return world.training;
}

export async function holds(world: TrainingWorld, day: string, exercises: string[]) {
	const found = await findWorkoutDay(world, day);
	if (!found) throw new Error(`no Workout Day is shown as ${day}`);
	const added = await world.programs.addPrescriptions(found.day, exercises.map(catalogueId));
	if (!added.ok) throw new Error(`could not add to ${day}: ${added.problem}`);
}

export async function prescriptionIn(world: TrainingWorld, day: string, exercise: string) {
	const { id } = (await workoutDayNamed(world, day)).day;
	const held = await world.programs.prescriptions(id);
	const found = held.find((prescription) => prescription.exercise === exercise);
	if (!found) throw new Error(`${day} does not hold ${exercise}`);
	return found;
}

export async function workoutDayPlan(world: TrainingWorld, day: string) {
	const { id } = (await workoutDayNamed(world, day)).day;
	return (await world.programs.prescriptions(id)).map(({ exercise }) => exercise);
}

export async function givenRotation(world: TrainingWorld, name: string, days = ROTATIONS[name]) {
	await openTraining(world);
	return givenWorkoutDays(world, name, days);
}

export async function givenTrainableProgram(world: TrainingWorld, name: string) {
	const id = await givenRotation(world, name);
	for (const day of ROTATIONS[name]) await holds(world, day, ['Cable Fly']);
	return id;
}

export async function startCycle(world: TrainingWorld, name: string, weeks: CycleDraft['weeks']) {
	const training = await trainingOf(world);
	world.action = 'start';
	const result = await training.start({ programId: await idOfProgram(world, name), weeks });
	world.result = result;
	return result;
}

export async function givenRunningCycle(world: TrainingWorld, name: string, weeks = 10) {
	await givenTrainableProgram(world, name);
	const started = await startCycle(world, name, weeks);
	if (!started.ok) throw new Error(`could not start a Cycle of ${name}: ${started.problem}`);
}

export async function runningCycle(world: TrainingWorld) {
	const { cycle } = await (await trainingOf(world)).home.read();
	if (!cycle) throw new Error('no Cycle runs');
	return cycle;
}

export async function endCycle(world: TrainingWorld) {
	const result = await world.training.end((await runningCycle(world)).id);
	world.action = 'end';
	world.result = result;
	return result;
}

export async function endedEarlyOf(world: TrainingWorld, name: string) {
	const programId = await idOfProgram(world, name);
	return (await world.training.endedEarly.read()).filter((cycle) => cycle.programId === programId);
}

export async function cycleDayPlace(world: TrainingWorld, day: number, week?: number) {
	const cycle = await runningCycle(world);
	return { cycleId: cycle.id, week: week ?? cycle.currentWeek, day };
}

export async function openCycleDay(world: TrainingWorld, day: number, week?: number) {
	const page = await world.training.cycleDay(await cycleDayPlace(world, day, week)).read();
	if (!page) throw new Error(`Cycle Day ${day} is not in the running Cycle`);
	return page;
}

export async function skipCycleDay(world: TrainingWorld, day: number) {
	const place = await cycleDayPlace(world, day);
	const result = await world.training.skip(place);
	world.action = 'skip';
	world.result = result;
	world.undo = () => world.training.undoSkip(place);
	return result;
}

export async function givenSkipped(world: TrainingWorld, day: number) {
	const skipped = await skipCycleDay(world, day);
	if (!skipped.ok) throw new Error(`could not skip Cycle Day ${day}: ${skipped.problem}`);
}

export async function givenCycleInWeek(
	world: TrainingWorld,
	name: string,
	week: number,
	weeks?: number
) {
	await givenRunningCycle(world, name, weeks);
	const { weeks: planned } = await runningCycle(world);
	for (const { day } of planned.slice(0, week - 1).flat()) await givenSkipped(world, day);
}
