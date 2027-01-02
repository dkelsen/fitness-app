import { expect, it, onTestFinished } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
	expectProblemAtReps,
	expectSetLogged,
	field,
	logButton,
	logInSheet,
	openSetWithNoReps,
	openWithLastTime,
	openWithSetLogged,
	sheet,
	sheetPlaces,
	typeOverSet
} from '#lib/testing/logging-screen.js';
import { boxOf, colorOf, colorOfToken, isOnTop, middleOf, placeOf } from '#lib/testing/measure.js';
import { setBox, type TrainingScreen } from '#lib/testing/training-screen.js';

const clearButton = (world: TrainingScreen) =>
	sheet(world).getByRole('button', { name: 'Clear', exact: true });
const nameHeading = (world: TrainingScreen) => sheet(world).getByRole('heading');
const undoButton = (world: TrainingScreen) =>
	world.screen.getByRole('button', { name: 'Undo', exact: true });
const tooltip = () => document.querySelector('[data-tooltip]')!;

function buttonAt({ x, y, width, height }: DOMRect): HTMLButtonElement {
	const button = document.createElement('button');
	button.style.cssText = `position: fixed; z-index: 100; left: ${x}px; top: ${y}px; width: ${width}px; height: ${height}px;`;
	document.body.append(button);
	onTestFinished(() => button.remove());
	return button;
}

async function openLoggedSet(world: TrainingScreen) {
	await openWithSetLogged(world, 'Barbell Bench Press', '80 × 7');
	await setBox(world, 1).click();
	await expect.element(clearButton(world)).toBeVisible();
	await expect.poll(() => boxOf(sheet(world).element()).bottom).toBe(innerHeight);
}

const sheetBox = (world: TrainingScreen, name: string) =>
	boxOf(sheet(world).getByRole('textbox', { name, exact: true }).element());

it('Logging', async () => {
	const world = {} as TrainingScreen;
	await openWithLastTime(world, 'Barbell Bench Press', '80 × 8');

	await logInSheet(world, 1, 'Reps', '7');

	const box = await expectSetLogged(world, 1, '80 × 7');
	await expect.poll(() => colorOf(box.element())).toBe(colorOfToken('--ink'));
});

it("An error shows on Log, and the sheet doesn't move", async () => {
	const world = {} as TrainingScreen;
	await openSetWithNoReps(world, 1, 'Barbell Bench Press');
	const before = sheetPlaces(world);

	await logButton(world).click();

	await expectProblemAtReps(world, 'Enter the reps.');
	expect(sheetPlaces(world)).toEqual(before);
});

it('Typing replaces the old numbers', async () => {
	const world = {} as TrainingScreen;
	await openWithSetLogged(world, 'Barbell Bench Press', '80 × 7');

	await typeOverSet(world, 1, '8', '82.5');

	const box = await expectSetLogged(world, 1, '82.5 × 8');
	await expect.poll(() => colorOf(box.element())).toBe(colorOfToken('--ink'));
});

it('The sheet of a logged Set holds only Log at the bottom, and Clear in its header', async () => {
	const world = {} as TrainingScreen;
	await openWithSetLogged(world, 'Barbell Bench Press', '80 × 7');

	await setBox(world, 1).click();

	await expect.element(clearButton(world)).toBeVisible();
	const log = boxOf(logButton(world).element());
	expect(log.left).toBeCloseTo(sheetBox(world, 'Weight').left, 0);
	expect(log.right).toBeCloseTo(sheetBox(world, 'Reps').right, 0);
	expect(boxOf(clearButton(world).element()).bottom).toBeLessThan(sheetBox(world, 'Weight').top);
});

it('Clear is at the top right, on the line with the Exercise name and away from Log', async () => {
	const world = {} as TrainingScreen;
	const name = 'Single-Arm Half-Kneeling Landmine Shoulder Press With Pause';
	await openWithSetLogged(world, name, '80 × 7');

	await setBox(world, 1).click();

	await expect.element(clearButton(world)).toBeVisible();
	const clear = boxOf(clearButton(world).element());
	const heading = boxOf(nameHeading(world).element());
	expect(clear.width).toBe(48);
	expect(clear.height).toBe(48);
	expect(clear.right).toBeCloseTo(sheetBox(world, 'Reps').right, 0);
	expect(heading.right).toBeLessThanOrEqual(clear.left);
	expect(heading.height).toBeGreaterThan(clear.height);
	const firstLine = document.createRange();
	firstLine.selectNodeContents(nameHeading(world).element());
	expect(middleOf(firstLine.getClientRects()[0])).toBeCloseTo(middleOf(clear), -0.5);
	expect(boxOf(logButton(world).element()).top - clear.bottom).toBeGreaterThan(100);
});

it('A Set that is not logged has no Clear, and its sheet is laid out the same', async () => {
	const world = {} as TrainingScreen;
	await openWithSetLogged(world, 'Barbell Bench Press', '80 × 7');
	const places = () => ({
		sheet: placeOf(sheet(world).element()),
		name: boxOf(nameHeading(world).element()).top,
		weight: sheetBox(world, 'Weight').top,
		log: placeOf(logButton(world).element())
	});
	await setBox(world, 1).click();
	await expect.element(clearButton(world)).toBeVisible();
	await expect.poll(() => boxOf(sheet(world).element()).bottom).toBe(innerHeight);
	const logged = places();
	await userEvent.keyboard('{Escape}');
	await expect.element(sheet(world)).not.toBeInTheDocument();

	await setBox(world, 2).click();

	await expect.element(logButton(world)).toBeVisible();
	await expect.element(clearButton(world)).not.toBeInTheDocument();
	await expect.poll(places).toEqual(logged);
});

it('After a tap on Clear, its place takes no tap for a moment, and Undo does at once', async () => {
	const world = {} as TrainingScreen;
	await openLoggedSet(world);
	const place = boxOf(clearButton(world).element());

	await clearButton(world).click();
	await expect.element(sheet(world)).not.toBeInTheDocument();

	const behind = buttonAt(place);
	expect(isOnTop(behind)).toBe(false);
	expect(isOnTop(undoButton(world).element())).toBe(true);
	expect(isOnTop(buttonAt(new DOMRect(8, place.y, 48, 48)))).toBe(true);
	await expect.poll(() => isOnTop(behind)).toBe(true);
});

it('Clear by keyboard leaves no dead place behind', async () => {
	const world = {} as TrainingScreen;
	await openLoggedSet(world);
	const place = boxOf(clearButton(world).element());

	(clearButton(world).element() as HTMLElement).focus();
	await userEvent.keyboard('{Enter}');
	await expect.element(sheet(world)).not.toBeInTheDocument();

	expect(isOnTop(buttonAt(place))).toBe(true);
});

it("Clear's focus ring stays inside the button, and its tooltip is above it", async () => {
	const world = {} as TrainingScreen;
	await openLoggedSet(world);
	await field(world, 'Weight').click();

	await userEvent.tab({ shift: true });

	const clear = clearButton(world).element();
	await expect.element(clearButton(world)).toHaveFocus();
	const ring = getComputedStyle(clear);
	expect(parseFloat(ring.outlineOffset)).toBeLessThanOrEqual(-parseFloat(ring.outlineWidth));
	await expect.poll(() => tooltip()).toBeTruthy();
	await expect.poll(() => boxOf(tooltip()).bottom).toBeLessThanOrEqual(boxOf(clear).top);
});
