import { expect, vi } from 'vitest';
import { deviceExercises, devicePrograms, deviceTraining } from '#lib/device-store.js';
import { page as router } from './fake-router.svelte.js';
import {
	finishDay,
	givenProgramOnDevice,
	openPage,
	placeOf,
	startCycleOf,
	type TrainingScreen
} from './training-screen.js';
import { idOnDevice } from './exercise-screens.js';

const noonOn = (day: string) => new Date(`${day} 2026 12:00:00`);

export function tuesdays(from: string, to: string): string[] {
	const days = [];
	for (const day = noonOn(from); day <= noonOn(to); day.setDate(day.getDate() + 7))
		days.push(`${day.getDate()} ${day.toLocaleString('en-GB', { month: 'long' })}`);
	return days;
}

async function givenCycleWith(exercise: string): Promise<string> {
	const added = await (
		await deviceExercises()
	).add({ name: exercise, primaryMuscle: 'quads', secondaryMuscles: [], timed: false });
	if (!added.ok) throw new Error(`could not add ${exercise}: ${added.problem}`);
	const programs = await devicePrograms();
	const programId = await givenProgramOnDevice('Push Pull Legs');
	for (const day of await programs.workoutDays(programId)) {
		const planned = await programs.addPrescriptions(day, [added.id]);
		if (!planned.ok) throw new Error(`could not add to ${day.name}: ${planned.problem}`);
	}
	await startCycleOf(programId);
	return added.id;
}

export async function givenDaysDone(
	exercise: string,
	days: readonly string[],
	typed: readonly { weight: string; count: string }[] = []
) {
	vi.useFakeTimers({ toFake: ['Date'] });
	vi.setSystemTime(noonOn('1 January'));
	await givenCycleWith(exercise);
	const training = await deviceTraining();
	const { cycle } = await training.home.read();
	const places = cycle?.weeks.flat() ?? [];
	for (const [at, day] of days.entries()) {
		vi.setSystemTime(noonOn(day));
		const place = await placeOf(places[at].week, places[at].day);
		const shown = await training.logging(place).read();
		const box = shown?.exercises.find((one) => one.exercise === exercise)?.boxes[0];
		if (!box) throw new Error(`${exercise} has no Set to log on ${day}`);
		const set = typed[at] ?? { weight: '50', count: '8' };
		const logged = await training.log(place, {
			...box.place,
			weight: String(set.weight),
			count: String(set.count)
		});
		if (!logged.ok) throw new Error(`could not log on ${day}: ${logged.problem}`);
		await finishDay(place);
	}
	vi.setSystemTime(noonOn('31 December'));
}

export async function requiredIdOnDevice(exercise: string): Promise<string> {
	const id = await idOnDevice(exercise);
	if (!id) throw new Error(`no Exercise is named ${exercise}`);
	return id;
}

export async function tapInProgress(world: TrainingScreen, exercise: string) {
	const id = await requiredIdOnDevice(exercise);
	await openPage(world, '/progress');
	router.params = { id };
	await world.screen
		.getByRole('main')
		.getByRole('link', { name: new RegExp(`^${exercise} `) })
		.click();
}

export async function expectDays(world: TrainingScreen, days: readonly string[]) {
	const headings = world.screen.getByRole('main').getByRole('heading', { level: 3 });
	await expect
		.poll(() => headings.elements().map((heading) => heading.textContent?.trim()))
		.toEqual(days.map((day) => `Tue ${day}`));
}
