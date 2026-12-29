import { boxesOf, mustFinish, mustLog, openLogging, type LoggingWorld } from './logging-world.js';
import {
	givenRotation,
	holds,
	prescriptionIn,
	runningCycle,
	startCycle
} from './training-world.js';

export interface LastTimeWorld extends LoggingWorld {
	opened: { weight: string; count: string };
}

interface Plan {
	from?: number;
	to?: number;
	sets?: number;
}

interface Trained extends Plan {
	exercise?: string;
	texts: readonly string[];
}

const DAY = 24 * 3_600_000;

export function daysLater(world: LastTimeWorld, days: number) {
	world.time += days * DAY;
}

export async function givenCycleWith(
	world: LastTimeWorld,
	exercises: readonly string[],
	program = 'Push Pull Legs',
	days = ['Push', 'Pull', 'Legs']
) {
	await givenRotation(world, program, days);
	for (const day of days) await holds(world, day, [...exercises]);
	const started = await startCycle(world, program, 10);
	if (!started.ok) throw new Error(`could not start a Cycle: ${started.problem}`);
}

export async function planIn(world: LastTimeWorld, day: string, exercise: string, plan: Plan) {
	const { id, sets, from, to } = await prescriptionIn(world, day, exercise);
	const edited = await world.programs.editPrescription(id, { sets, from, to, ...plan });
	if (!edited.ok) throw new Error(`could not plan ${exercise}: ${edited.problem}`);
}

export async function nextDay(world: LastTimeWorld) {
	const { weeks } = await runningCycle(world);
	const next = weeks.flat().find((day) => day.state === 'next');
	if (!next) throw new Error('the Cycle has no next Cycle Day');
	return next;
}

export async function openNextDay(world: LastTimeWorld, exercise: string, plan: Plan = {}) {
	const { name, day } = await nextDay(world);
	await planIn(world, name, exercise, plan);
	await openLogging(world, day);
	return name;
}

export async function logTexts(world: LastTimeWorld, exercise: string, texts: readonly string[]) {
	for (const [at, text] of texts.entries()) {
		if (text === '–') continue;
		const [weight, count] = text.replace('BW', '').split(' × ');
		await mustLog(world, { exercise, number: at + 1, weight, count });
	}
}

export async function trainNextDay(
	world: LastTimeWorld,
	{ exercise = 'Cable Fly', texts, ...plan }: Trained
) {
	const name = await openNextDay(world, exercise, plan);
	await logTexts(world, exercise, texts);
	await mustFinish(world);
	return name;
}

export async function shownAsLastTime(world: LastTimeWorld, exercise = 'Cable Fly') {
	return (await boxesOf(world, exercise)).map(({ logged, last, text }) => ({
		logged: logged !== undefined,
		last,
		text
	}));
}

export const asLastTime = (text: string) => ({
	logged: false,
	last: text === '–' ? undefined : text,
	text
});

export async function openSet(world: LastTimeWorld, number: number, exercise: string) {
	world.opened = (await boxesOf(world, exercise))[number - 1].start;
}
