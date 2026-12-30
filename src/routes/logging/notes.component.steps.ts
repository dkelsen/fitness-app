import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page as browser } from 'vitest/browser';
import { page as router } from '#lib/testing/fake-router.svelte.js';
import {
	cardOf,
	changeExerciseNote,
	exerciseOf,
	givenAllNotes,
	openCard,
	PLAN,
	planToday,
	writeExerciseNote,
	writeSessionNote,
	type NoteScreen
} from '#lib/testing/notes-screen.js';
import { openLoggingPage } from '#lib/testing/training-screen.js';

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

Given(
	'{string} at {int}–{int} reps with the Exercise Note {string}',
	async (world: NoteScreen, name: string, from: number, to: number, note: string) => {
		if (from !== PLAN.from || to !== PLAN.to) throw new Error('the card plans 6–8 reps');
		await writeExerciseNote(world, name, note);
	}
);

Given(
	"{string} at {int}–{int} reps with the Exercise Note {string}, the Lifting Session Note {string} and last session's note {string}",
	async (world: NoteScreen, name: string, from: number, to: number, ...notes: string[]) => {
		await givenAllNotes(world, name, { ...PLAN, from, to }, notes);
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
	'{string} with the Lifting Session Note {string}',
	async (world: NoteScreen, name: string, note: string) => {
		const { exerciseId } = await planToday(world, name);
		await writeSessionNote(exerciseId, note);
	}
);

Given(
	'the Owner is changing the Lifting Session Note of {string} from {string} to {string}',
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
	'the Owner opened the Lifting Session Note {string} of {string} to change it',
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

When('the Owner reads the Exercise Note and changes it to {string}', changeNote);

When(
	'the Owner reads the Lifting Session Note and changes it to {string}',
	async (world: NoteScreen, note: string) => {
		await openSessionNote(world);
		await saveTyped(note);
	}
);

When(
	'the Owner adds the first Lifting Session Note {string}',
	async (world: NoteScreen, note: string) => {
		await openLoggingPage(world);
		await openMenu(world);
		await menuItem(world, 'Add Session Note').click();
		await saveTyped(note);
	}
);

When('the Owner adds the first Exercise Note {string}', async (world: NoteScreen, note: string) => {
	await openLoggingPage(world);
	await openMenu(world);
	await menuItem(world, 'Add Exercise Note').click();
	await saveTyped(note);
});

When("the Owner opens last session's note {string}", async (world: NoteScreen, note: string) => {
	await openLoggingPage(world);
	await cardOf(world).getByText(note, { exact: true }).click();
});

When('the Owner saves the changed note', async () => {
	await layer().getByRole('button', { name: 'Save', exact: true }).click();
});

When('the Owner saves without changing anything', async () => {
	await layer().getByRole('button', { name: 'Save', exact: true }).click();
});

When('the Owner clears its Exercise Note', async (world: NoteScreen) => {
	await changeNote(world, '');
});

Then(
	'the Owner is back to logging, and the Exercise Note is {string}',
	async (world: NoteScreen, note: string) => {
		await expect.element(layer()).not.toBeInTheDocument();
		expect(router.url.pathname).toBe('/logging');
		const shownNote = () => noteLine(world).element().textContent.trim().split(' · ').at(-1);
		await expect.poll(shownNote).toBe(note);
		expect((await exerciseOf(world)).note).toBe(note);
	}
);

Then(
	'the logged Exercise shows only {string}, and the Owner can choose {string}',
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
	'the Owner is back to logging, and the Lifting Session Note is {string}',
	async (world: NoteScreen, note: string) => {
		await expect.element(layer()).not.toBeInTheDocument();
		expect(router.url.pathname).toBe('/logging');
		await noteButton(world).click();
		await expect.element(layer().getByText(note, { exact: true })).toBeVisible();
	}
);

Then(
	"the logged Exercise shows {string} and last session's note {string}, and offers the Lifting Session Note",
	async (world: NoteScreen, line: string, last: string) => {
		const card = cardOf(world);
		await expect.element(card.getByText(line, { exact: true })).toBeVisible();
		await expect
			.element(card.getByRole('button', { name: 'Session Note', exact: true }))
			.toBeVisible();
		await expect.element(card.getByText(last, { exact: true })).toBeVisible();
	}
);

Then('the logged Exercise shows {string}', async (world: NoteScreen, line: string) => {
	await expect.element(cardOf(world).getByText(line, { exact: true })).toBeVisible();
});

Then(
	'the app shows {string} reading {string}, with no way to change it',
	async (world: NoteScreen, title: string, note: string) => {
		const { name } = await exerciseOf(world);
		const sheet = browser.getByRole('dialog', { name: `${title}, ${name}`, exact: true });
		await expect.element(sheet.getByRole('heading', { name: title, exact: true })).toBeVisible();
		await expect.element(sheet.getByText(note, { exact: true })).toBeVisible();
		expect(sheet.getByRole('button', { name: 'Edit', exact: true }).elements()).toHaveLength(0);
	}
);

Then(
	'the Lifting Session Note {string} is not shown with the Exercise',
	(world: NoteScreen, note: string) => {
		expect(cardOf(world).element().textContent).not.toContain(note);
	}
);

Then(
	'the logged Exercise shows only {string}, with no {string} to read',
	async (world: NoteScreen, line: string, button: string) => {
		const card = cardOf(world);
		await expect.element(card.getByText(line, { exact: true })).toBeVisible();
		await expect
			.element(card.getByRole('button', { name: button, exact: true }))
			.not.toBeInTheDocument();
	}
);

Then(
	'the Owner can choose {string}, {string} or {string} for the Exercise',
	async (world: NoteScreen, ...items: string[]) => {
		await openMenu(world);
		for (const item of items) await expect.element(menuItem(world, item)).toBeVisible();
	}
);

Then(
	'the logged Exercise offers its {string} to read',
	async (world: NoteScreen, button: string) => {
		await expect
			.element(cardOf(world).getByRole('button', { name: button, exact: true }))
			.toBeVisible();
	}
);

Then(
	'the Owner can add {string} but not {string}',
	async (world: NoteScreen, item: string, gone: string) => {
		await openMenu(world);
		await expect.element(menuItem(world, item)).toBeVisible();
		await expect.element(menuItem(world, gone)).not.toBeInTheDocument();
	}
);
