import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page as browser } from 'vitest/browser';
import { deviceExercises, deviceTraining } from '#lib/device-store.js';
import { draftOf } from '#lib/exercises/exercises.js';
import { page as router } from '#lib/testing/fake-router.svelte.js';
import { boxOf } from '#lib/testing/measure.js';
import { exerciseId } from '#lib/testing/program-screen.js';
import {
	givenDayPlanned,
	givenLastTime,
	openLoggingPage,
	placeOf,
	type TrainingScreen as World
} from '#lib/testing/training-screen.js';

type NoteName = 'Exercise Note' | 'Session Note';

type NoteScreen = World & { exerciseId: string; changing: NoteName; editing: string };

const PLAN = { sets: 3, from: 6, to: 8 };

async function exerciseOf(world: NoteScreen) {
	const exercise = await (await deviceExercises()).find(world.exerciseId);
	if (!exercise) throw new Error('the Exercise is not on this Device');
	return exercise;
}

async function openCard(world: NoteScreen) {
	const { name } = await exerciseOf(world);
	await givenDayPlanned('Push', [{ exercise: name, plan: PLAN }]);
	await openLoggingPage(world);
	await expect.element(cardOf(world)).toBeVisible();
}

const cardOf = (world: NoteScreen) =>
	world.screen
		.getByRole('main')
		.getByRole('list', { name: 'Exercises', exact: true })
		.getByRole('listitem');

const noteLine = (world: NoteScreen) =>
	cardOf(world).getByRole('button', { name: /Exercise Note/ });

const noteButton = (world: NoteScreen) =>
	cardOf(world).getByRole('button', { name: 'Session Note', exact: true });

const menuItem = (world: NoteScreen, name: string) =>
	world.screen.getByRole('menuitem', { name, exact: true });

const layer = () => browser.getByRole('dialog', { name: /(Exercise|Session) Note/ });

async function openMenu(world: NoteScreen) {
	await cardOf(world)
		.getByRole('button', { name: /^More actions/ })
		.click();
	await expect.element(world.screen.getByRole('menu')).toBeVisible();
}

const editor = () => browser.getByRole('dialog').getByRole('textbox');

async function saveTyped(note: string) {
	await editor().fill(note);
	await layer().getByRole('button', { name: 'Save', exact: true }).click();
}

async function writeSessionNote(id: string, note: string) {
	const saved = await (await deviceTraining()).saveSessionNote(await placeOf(1, 1), id, note);
	if (!saved.ok) throw new Error(`could not save the Session Note: ${saved.problem}`);
}

async function planToday(world: NoteScreen, name: string, plan = PLAN) {
	world.exerciseId = await exerciseId(name);
	const [planned] = await givenDayPlanned('Push', [{ exercise: name, plan }]);
	return planned;
}

async function openSessionNote(world: NoteScreen) {
	await openLoggingPage(world);
	await noteButton(world).click();
	await layer().getByRole('button', { name: 'Edit', exact: true }).click();
}

async function openExerciseNote(world: NoteScreen) {
	await openCard(world);
	await noteLine(world).click();
	await layer().getByRole('button', { name: 'Edit', exact: true }).click();
}

async function changeNote(world: NoteScreen, note: string) {
	await openExerciseNote(world);
	await saveTyped(note);
}

async function writeExerciseNote(world: NoteScreen, name: string, note: string) {
	world.exerciseId = await exerciseId(name);
	await changeExerciseNote(world, note);
}

async function changeExerciseNote(world: NoteScreen, note: string) {
	const edit = { ...draftOf(await exerciseOf(world)), note };
	const saved = await (await deviceExercises()).edit(world.exerciseId, edit);
	if (!saved.ok) throw new Error(`could not save the Exercise Note: ${saved.problem}`);
}

Given(
	'{string} at {int}–{int} reps with the Exercise Note {string}',
	async (world: NoteScreen, name: string, from: number, to: number, note: string) => {
		if (from !== PLAN.from || to !== PLAN.to) throw new Error('the card plans 6–8 reps');
		await writeExerciseNote(world, name, note);
	}
);

Given(
	"{string} at {int}–{int} reps with the Exercise Note {string}, the Session Note {string} and last session's note {string}",
	async (world: NoteScreen, name: string, from: number, to: number, ...notes: string[]) => {
		const [lasting, today, last] = notes;
		await writeExerciseNote(world, name, lasting);
		const planned = await planToday(world, name, { ...PLAN, from, to });
		await writeSessionNote(planned.exerciseId, last);
		await givenLastTime(planned, ['80 × 8']);
		await writeSessionNote(planned.exerciseId, today);
	}
);

Given(
	'{string} at {int}–{int} reps with no notes',
	async (world: NoteScreen, name: string, from: number, to: number) => {
		await planToday(world, name, { ...PLAN, from, to });
	}
);

Given('{string} with no notes', async (world: NoteScreen, name: string) => {
	await planToday(world, name);
});

Given(
	'{string} with the Session Note {string}',
	async (world: NoteScreen, name: string, note: string) => {
		const { exerciseId } = await planToday(world, name);
		await writeSessionNote(exerciseId, note);
	}
);

Given(
	'the Owner is changing the Session Note of {string} from {string} to {string}',
	async (world: NoteScreen, name: string, before: string, typed: string) => {
		const { exerciseId } = await planToday(world, name);
		await writeSessionNote(exerciseId, before);
		await openSessionNote(world);
		await expect.element(editor()).toHaveValue(before);
		await editor().fill(typed);
		world.editing = world.changing = 'Session Note';
	}
);

Given(
	'the Owner opened the Exercise Note {string} of {string} to change it',
	async (world: NoteScreen, note: string, name: string) => {
		await writeExerciseNote(world, name, note);
		await openExerciseNote(world);
		await expect.element(editor()).toHaveValue(note);
		world.changing = 'Exercise Note';
	}
);

Given(
	'the Owner opened the Session Note {string} of {string} to change it',
	async (world: NoteScreen, note: string, name: string) => {
		const { exerciseId } = await planToday(world, name);
		await writeSessionNote(exerciseId, note);
		await openSessionNote(world);
		await expect.element(editor()).toHaveValue(note);
		world.changing = 'Session Note';
	}
);

const writeOnAnotherDevice = (world: NoteScreen, note: string) =>
	world.changing === 'Session Note'
		? writeSessionNote(world.exerciseId, note)
		: changeExerciseNote(world, note);

Given('another Device changed that note to {string} in the meantime', writeOnAnotherDevice);

Given('another Device removed that note in the meantime', (world: NoteScreen) =>
	writeOnAnotherDevice(world, '')
);

When(
	'the Owner opens the Exercise Note on its card, taps Edit, types {string} and taps Save',
	changeNote
);

When(
	'the Owner opens the Session Note on its card, taps Edit, types {string} and taps Save',
	async (world: NoteScreen, note: string) => {
		await openSessionNote(world);
		await saveTyped(note);
	}
);

When(
	'the Owner adds the Session Note {string} from the menu',
	async (world: NoteScreen, note: string) => {
		await openLoggingPage(world);
		await openMenu(world);
		await menuItem(world, 'Add Session Note').click();
		await saveTyped(note);
	}
);

When(
	'the Owner adds the Exercise Note {string} from the menu',
	async (world: NoteScreen, note: string) => {
		await openLoggingPage(world);
		await openMenu(world);
		await menuItem(world, 'Add Exercise Note').click();
		await saveTyped(note);
	}
);

When('the Owner taps {string} on its card', async (world: NoteScreen, note: string) => {
	await openLoggingPage(world);
	await cardOf(world).getByText(note, { exact: true }).click();
});

When('the Owner taps Save without a change', async () => {
	await layer().getByRole('button', { name: 'Save', exact: true }).click();
});

When('the Owner clears its Exercise Note and taps Save', async (world: NoteScreen) => {
	await changeNote(world, '');
});

Then(
	'the logging page shows again, and the Exercise Note is {string}',
	async (world: NoteScreen, note: string) => {
		await expect.element(layer()).not.toBeInTheDocument();
		expect(router.url.pathname).toBe('/logging');
		const shownNote = () => noteLine(world).element().textContent.trim().split(' · ').at(-1);
		await expect.poll(shownNote).toBe(note);
		expect((await exerciseOf(world)).note).toBe(note);
	}
);

Then(
	'its card reads {string}, and its menu offers {string}',
	async (world: NoteScreen, line: string, item: string) => {
		const card = cardOf(world);
		await expect.element(layer()).not.toBeInTheDocument();
		await expect.element(card.getByText(line, { exact: true })).toBeVisible();
		await card.getByRole('button', { name: /^More actions/ }).click();
		await expect
			.element(world.screen.getByRole('menuitem', { name: item, exact: true }))
			.toBeVisible();
	}
);

Then(
	'the logging page shows again, and the Session Note is {string}',
	async (world: NoteScreen, note: string) => {
		await expect.element(layer()).not.toBeInTheDocument();
		expect(router.url.pathname).toBe('/logging');
		await noteButton(world).click();
		await expect.element(layer().getByText(note, { exact: true })).toBeVisible();
	}
);

Then(
	'its card reads {string}, has the button {string}, and shows {string} below the Set boxes',
	async (world: NoteScreen, line: string, button: string, last: string) => {
		const card = cardOf(world);
		await expect.element(card.getByText(line, { exact: true })).toBeVisible();
		await expect.element(card.getByRole('button', { name: button, exact: true })).toBeVisible();
		const note = card.getByText(last, { exact: true });
		await expect.element(note).toBeVisible();
		const boxes = card.getByRole('group', { name: /^Sets of / });
		expect(boxOf(note.element()).top).toBeGreaterThanOrEqual(boxOf(boxes.element()).bottom);
	}
);

Then('its card reads {string}', async (world: NoteScreen, line: string) => {
	await expect.element(cardOf(world).getByText(line, { exact: true })).toBeVisible();
});

Then(
	'a sheet shows {string} with {string}, and has no Edit',
	async (world: NoteScreen, title: string, note: string) => {
		const { name } = await exerciseOf(world);
		const sheet = browser.getByRole('dialog', { name: `${title}, ${name}`, exact: true });
		await expect.element(sheet.getByRole('heading', { name: title, exact: true })).toBeVisible();
		await expect.element(sheet.getByText(note, { exact: true })).toBeVisible();
		expect(sheet.getByRole('button', { name: 'Edit', exact: true }).elements()).toHaveLength(0);
	}
);

Then("the card doesn't show {string}", (world: NoteScreen, note: string) => {
	expect(cardOf(world).element().textContent).not.toContain(note);
});

Then(
	'its card reads {string} and has no button {string}',
	async (world: NoteScreen, line: string, button: string) => {
		const card = cardOf(world);
		await expect.element(card.getByText(line, { exact: true })).toBeVisible();
		await expect
			.element(card.getByRole('button', { name: button, exact: true }))
			.not.toBeInTheDocument();
	}
);

Then(
	'its menu offers {string}, {string} and {string}',
	async (world: NoteScreen, ...items: string[]) => {
		await openMenu(world);
		for (const item of items) await expect.element(menuItem(world, item)).toBeVisible();
	}
);

Then('its card has the button {string}', async (world: NoteScreen, button: string) => {
	await expect
		.element(cardOf(world).getByRole('button', { name: button, exact: true }))
		.toBeVisible();
});

Then(
	'its menu offers {string} and not {string}',
	async (world: NoteScreen, item: string, gone: string) => {
		await openMenu(world);
		await expect.element(menuItem(world, item)).toBeVisible();
		await expect.element(menuItem(world, gone)).not.toBeInTheDocument();
	}
);
