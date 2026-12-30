import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import { placeOf } from './measure.js';
import {
	givenDayPlanned,
	givenLastTime,
	logSets,
	openLoggingPage,
	setBox,
	type TrainingScreen
} from './training-screen.js';

export const main = (world: TrainingScreen) => world.screen.getByRole('main');
export const sheet = (world: TrainingScreen) => world.screen.getByRole('dialog');
export const field = (world: TrainingScreen, name: string) =>
	sheet(world).getByRole('textbox', { name, exact: true });
export const logButton = (world: TrainingScreen) =>
	sheet(world).getByRole('button', { name: 'Log', exact: true });
export const sheetPlaces = (world: TrainingScreen) => ({
	sheet: placeOf(sheet(world).element()),
	log: placeOf(logButton(world).element())
});

export const boxesOf = (world: TrainingScreen, exercise: string) =>
	main(world)
		.getByRole('group', { name: `Sets of ${exercise}`, exact: true })
		.getByRole('button');

export async function expectBoxes(world: TrainingScreen, exercise: string, texts: string[]) {
	const boxes = boxesOf(world, exercise);
	await expect.poll(() => boxes.elements().map((box) => box.textContent.trim())).toEqual(texts);
	return boxes.elements();
}

export async function openSetWithNoReps(world: TrainingScreen, number: number, exercise: string) {
	await givenDayPlanned('Push', [{ exercise }]);
	await openLoggingPage(world);
	await setBox(world, number).click();
	await expect.element(field(world, 'Weight')).toHaveFocus();
	await expect.element(field(world, 'Reps')).toHaveValue('');
}

export async function openWithSetLogged(world: TrainingScreen, exercise: string, text: string) {
	const [planned] = await givenDayPlanned('Push', [{ exercise }]);
	await logSets(planned, [text]);
	await openLoggingPage(world);
}

export async function openWithLastTime(world: TrainingScreen, exercise: string, text: string) {
	const [planned] = await givenDayPlanned('Push', [{ exercise }]);
	await givenLastTime(planned, [text]);
	await openLoggingPage(world);
}

export async function logInSheet(
	world: TrainingScreen,
	number: number,
	name: string,
	text: string
) {
	await setBox(world, number).click();
	await field(world, name).fill(text);
	await logButton(world).click();
}

export async function typeOverSet(
	world: TrainingScreen,
	number: number,
	count: string,
	weight: string
) {
	await setBox(world, number).click();
	await expect.element(field(world, 'Reps')).toHaveFocus();
	await userEvent.keyboard(count);
	await field(world, 'Weight').click();
	await userEvent.keyboard(weight);
	await logButton(world).click();
}

export async function expectSetLogged(world: TrainingScreen, number: number, text: string) {
	await expect.element(sheet(world)).not.toBeInTheDocument();
	const box = setBox(world, number);
	await expect.element(box).toHaveAccessibleName(`Set ${number}, ${text}`);
	await expect.element(box).toHaveTextContent(text);
	return box;
}

export async function expectProblemAtReps(world: TrainingScreen, problem: string) {
	await expect.element(field(world, 'Reps')).toHaveAccessibleDescription(problem);
	await expect.element(sheet(world).getByText(problem, { exact: true })).toBeVisible();
	await expect.element(field(world, 'Reps')).toHaveFocus();
}
