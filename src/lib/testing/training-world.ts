import { programSources } from '../training/sources.js';
import {
	trainingLog,
	type CycleDay,
	type CycleDraft,
	type Home,
	type StartableProgram,
	type TrainingLog
} from '../training/training.js';
import {
	findWorkoutDay,
	givenWorkoutDays,
	idOfProgram,
	openPrograms,
	type ProgramWorld
} from './program-world.js';
import { catalogueId } from './exercise-catalogue.js';

export interface TrainingWorld extends ProgramWorld {
	training: TrainingLog;
	time: number;
	home: Home;
	startable: StartableProgram[];
	cycleDays: CycleDay[];
}

const ROTATIONS: Record<string, string[]> = {
	'Push Pull Legs': ['Push', 'Pull', 'Legs'],
	'Upper Lower': ['Upper', 'Lower']
};

const MONDAY = Date.parse('2030-03-18T10:00:00Z');

export async function openTraining(world: TrainingWorld): Promise<void> {
	if (world.programs) return;
	world.time = MONDAY;
	const now = () => world.time;
	await openPrograms(world, { sources: programSources, now });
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
