import { After, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page } from 'vitest/browser';
import { back } from '#lib/testing/fake-router.svelte.js';
import { beforeEachRecordWrite } from '#lib/testing/record-writes.js';
import {
	givenProgramOnDevice,
	givenTrainableProgram,
	openPage,
	programChoice,
	startCycleOf,
	startForm,
	weeksField,
	type TrainingScreen as World
} from '#lib/testing/training-screen.js';

const endQuestion = () =>
	page.getByRole('alertdialog', { name: 'End your current Cycle?', exact: true });

const menuItem = (name: string) => page.getByRole('menuitem', { name, exact: true });

async function givenProgramsWithACycleOf(world: World, name: string) {
	await startCycleOf(await givenTrainableProgram(name));
	await openPage(world, '/programs');
}

Given(
	'a running Cycle of {string} and the Program {string}',
	async (world: World, name: string, other: string) => {
		await givenTrainableProgram(other);
		await givenProgramsWithACycleOf(world, name);
	}
);

Given('a running Cycle of {string}', givenProgramsWithACycleOf);

Given('the Program {string} with a running Cycle', givenProgramsWithACycleOf);

Given('the Program {string} with no Cycle', async (world: World, name: string) => {
	await givenTrainableProgram(name);
	await openPage(world, '/programs');
});

Given('the Program {string} with no Exercises', async (world: World, name: string) => {
	await givenProgramOnDevice(name);
	await openPage(world, '/programs');
});

Given(
	'the Owner is starting a Cycle of {string} with {int} Cycle Weeks',
	async (world: World, name: string, weeks: number) => {
		await givenTrainableProgram('Push Pull Legs');
		await givenTrainableProgram(name);
		await openPage(world, '/');
		await page.getByRole('button', { name: 'Start a Cycle', exact: true }).click();
		await programChoice(name).click();
		await weeksField().fill(String(weeks));
	}
);

let saveAgain = () => {};

After(() => {
	saveAgain();
	return Promise.resolve();
});

Given("the Device can't save", () => {
	saveAgain = beforeEachRecordWrite(IDBObjectStore.prototype, () => {
		throw new DOMException('Disk full', 'QuotaExceededError');
	});
});

When('the Device can save again', () => saveAgain());

async function chooseForProgram(world: World, name: string, item: string) {
	await world.screen.getByRole('button', { name: `More actions for ${name}`, exact: true }).click();
	await menuItem(item).click();
}

When('the Owner asks to start a Cycle of {string}', async (world: World, name: string) => {
	await chooseForProgram(world, name, 'Start a Cycle');
});

When('the Owner asks to end the Cycle of {string}', async (world: World, name: string) => {
	await chooseForProgram(world, name, 'End Cycle');
});

When('the Owner looks at what can be done with {string}', async (world: World, name: string) => {
	await world.screen.getByRole('button', { name: `More actions for ${name}`, exact: true }).click();
});

When('the Owner confirms ending the Cycle', async () => {
	await endQuestion().getByRole('button', { name: 'End Cycle', exact: true }).click();
});

When('the Owner agrees to end the current Cycle', async () => {
	await endQuestion().getByRole('button', { name: 'Continue', exact: true }).click();
});

When('the Owner accepts the message', async () => {
	await page.getByRole('alertdialog').getByRole('button', { name: 'OK', exact: true }).click();
});

async function keepEditing() {
	await page.getByRole('button', { name: 'Keep editing', exact: true }).click();
}

When('the Owner chooses to keep editing the new Cycle', keepEditing);

When('the Owner goes Back and chooses to keep editing', async () => {
	await back();
	await keepEditing();
	await expect
		.element(page.getByRole('button', { name: 'Keep editing', exact: true }))
		.not.toBeInTheDocument();
});

Then(
	'{string} and {int} Cycle Weeks are still picked for the new Cycle',
	async (_world: World, name: string, weeks: number) => {
		await expect.element(startForm()).toBeVisible();
		await expect.element(programChoice(name)).toBeChecked();
		await expect.element(weeksField()).toHaveValue(String(weeks));
	}
);

async function expectDialog(headline: string, text: string) {
	const dialog = page.getByRole('alertdialog', { name: headline, exact: true });
	await expect.element(dialog).toBeVisible();
	await expect.element(dialog).toHaveAccessibleDescription(text);
}

Then(
	'the dialog says {string} and {string}',
	async (_world: World, headline: string, text: string) => {
		await expectDialog(headline, text);
	}
);

Then('the app asks {string}: {string}', async (_world: World, question: string, text: string) => {
	await expectDialog(question, text);
});

Then(
	'the app tells the Owner {string}: {string}',
	async (_world: World, headline: string, text: string) => {
		await expectDialog(headline, text);
	}
);

Then(
	'after the Owner goes on, {string} is picked for the new Cycle',
	async (_world: World, name: string) => {
		await endQuestion().getByRole('button', { name: 'Continue', exact: true }).click();
		await expect.element(startForm()).toBeVisible();
		await expect.element(programChoice(name)).toBeChecked();
	}
);

Then('the question is gone and the focus is on the new Cycle', async () => {
	await expect.element(startForm()).toBeVisible();
	await expect.element(endQuestion()).not.toBeInTheDocument();
	expect(startForm().element().contains(document.activeElement)).toBe(true);
});

Then('the Owner can then end the Cycle', async (world: World) => {
	await endQuestion().getByRole('button', { name: 'End Cycle', exact: true }).click();
	await expect.element(endQuestion()).not.toBeInTheDocument();
	const program = world.screen.getByRole('main').getByRole('link', { name: /^Push Pull Legs/ });
	await expect.element(program).not.toHaveTextContent('Cycle running');
});

async function expectOnly(offered: string, missing: string) {
	await expect.element(menuItem(offered)).toBeVisible();
	expect(menuItem(missing).elements()).toHaveLength(0);
}

Then('the Owner can start a Cycle but not end one', async () => {
	await expectOnly('Start a Cycle', 'End Cycle');
});

Then('the Owner can end the Cycle but not start one', async () => {
	await expectOnly('End Cycle', 'Start a Cycle');
});

Then('the Owner can neither start nor end a Cycle', async () => {
	await expect.element(menuItem('Duplicate')).toBeVisible();
	expect(menuItem('Start a Cycle').elements()).toHaveLength(0);
	expect(menuItem('End Cycle').elements()).toHaveLength(0);
});
