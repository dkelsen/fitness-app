import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { back } from '#lib/navigation/browser-history.js';
import { hasLeftTheApp, page } from '#lib/testing/fake-router.svelte.js';
import { expectBoxes, main } from '#lib/testing/logging-screen.js';
import {
	expectOneCard,
	givenDayPlanned,
	givenLastTime,
	givenSupersetPlanned,
	logSets,
	openLoggingPage,
	openPage,
	setBox,
	type TrainingScreen as World
} from '#lib/testing/training-screen.js';

type LoggingScreen = World & { together: string[] };

const GAP_WHILE_SAVING_MS = 1;
const BOTH_TAPS_DONE_MS = 300;

const waitFor = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const title = (world: World, name: string) =>
	main(world).getByRole('heading', { level: 1, name, exact: true });
const resume = (world: World) => world.screen.getByRole('button', { name: /Resume$/ });

Given(
	/^"([^"]*)" plans "([^"]*)" at (\d+) × (\d+)–(\d+), last time (.+), and "([^"]*)" at (\d+) × (\d+)–(\d+), never done$/,
	async (_world: World, name: string, first: string, ...cells: string[]) => {
		const [sets, from, to, texts, second, otherSets, otherFrom, otherTo] = cells;
		const plan = (...numbers: string[]) => {
			const [planned, lowest, highest] = numbers.map(Number);
			return { sets: planned, from: lowest, to: highest };
		};
		const [done] = await givenDayPlanned(name, [
			{ exercise: first, plan: plan(sets, from, to) },
			{ exercise: second, plan: plan(otherSets, otherFrom, otherTo) }
		]);
		await givenLastTime(done, texts.split(', '));
	}
);

Given(
	'{string} plans {string} and {string} as a Superset',
	async (world: LoggingScreen, name: string, ...exercises: string[]) => {
		await givenSupersetPlanned(name, exercises);
		world.together = exercises;
	}
);

Given(
	'the Lifting Session {string} in progress on the logging page',
	async (world: World, name: string) => {
		const [planned] = await givenDayPlanned(name, [{ exercise: 'Cable Fly' }]);
		await logSets(planned, ['20 × 12']);
		await openLoggingPage(world);
		await expect.element(title(world, name)).toBeVisible();
	}
);

Given(
	'the Lifting Session {string} in progress with {int} Set(s) missing',
	async (world: World, name: string, missing: number) => {
		const [first, second] = await givenDayPlanned(name, [
			{ exercise: 'Cable Fly' },
			{ exercise: 'Push-Up' }
		]);
		const boxes = [first, second].flatMap((planned) =>
			Array.from({ length: planned.sets }, () => planned)
		);
		const logged = boxes.slice(0, boxes.length - missing);
		for (const planned of [first, second])
			await logSets(
				planned,
				logged.filter((one) => one === planned).map(() => '20 × 12')
			);
		await openLoggingPage(world);
	}
);

Given(
	'the Lifting Session {string} in progress with all Sets logged',
	async (world: World, name: string) => {
		const [planned] = await givenDayPlanned(name, [{ exercise: 'Cable Fly' }]);
		await logSets(planned, Array(planned.sets).fill('20 × 12'));
		await openLoggingPage(world);
	}
);

const tapFinish = (world: World) =>
	main(world).getByRole('button', { name: 'Finish', exact: true }).click();

const confirmButton = (world: World) =>
	world.screen.getByRole('alertdialog').getByRole('button', { name: 'Finish', exact: true });

When('the Owner tries to finish the Lifting Session', tapFinish);

When('the Owner tries to finish the Lifting Session and confirms', async (world: World) => {
	await tapFinish(world);
	await confirmButton(world).click();
});

When('the Owner taps Finish and confirms it with a double tap', async (world: World) => {
	await tapFinish(world);
	await expect.element(confirmButton(world)).toBeVisible();
	const confirm = confirmButton(world).element() as HTMLElement;
	confirm.click();
	await waitFor(GAP_WHILE_SAVING_MS);
	confirm.click();
	await waitFor(BOTH_TAPS_DONE_MS);
});

When('the Owner starts {string}', async (world: World, name: string) => {
	await openPage(world, '/');
	const card = main(world).getByRole('listitem').filter({ hasText: name }).first();
	await card.getByRole('link', { name: 'Start', exact: true }).click();
});

When('the Owner starts the next Cycle Day from its page', async (world: World) => {
	await main(world).getByRole('link', { name: 'Start', exact: true }).click();
	await expect.poll(() => page.url.pathname).toBe('/logging');
	await expect.element(setBox(world, 1)).toBeVisible();
});

When('the Owner goes Back and opens Programs', async (world: World) => {
	await back();
	await expect.element(title(world, 'Home')).toBeInTheDocument();
	await world.screen.getByRole('button', { name: 'Programs', exact: true }).click();
	await expect.element(title(world, 'Programs')).toBeInTheDocument();
});

When('the Owner opens the logging page', async (world: World) => {
	await openLoggingPage(world);
});

Then(
	"{string} asks for {string}, with last time's {string}, {string} and {string}",
	async (world: World, exercise: string, range: string, ...texts: string[]) => {
		const card = main(world).getByRole('listitem').filter({ hasText: exercise });
		await expect.element(card.getByText(range, { exact: true })).toBeVisible();
		await expectBoxes(world, exercise, texts);
	}
);

Then(
	'{string} has two Sets with nothing to go by, {string} and {string}',
	async (world: World, exercise: string, ...texts: string[]) => {
		await expectBoxes(world, exercise, texts);
	}
);

Then('the Owner cannot finish yet', async (world: World) => {
	await expect.element(setBox(world, 1).first()).toBeVisible();
	expect(
		main(world)
			.getByRole('button', { name: /Finish/ })
			.elements()
	).toEqual([]);
});

Then('Programs offers to resume {string}', async (world: World, text: string) => {
	await expect.element(title(world, 'Programs')).toBeInTheDocument();
	await expect.element(resume(world)).toBeVisible();
	await expect.element(resume(world)).toHaveAccessibleName(`${text} Resume`);
});

Then('resuming takes the Owner back to logging {string}', async (world: World, name: string) => {
	await resume(world).click();
	await expect.element(title(world, name)).toBeVisible();
	expect(page.url.pathname).toBe('/logging');
});

async function expectDoneOnHome(world: World) {
	await expect.element(title(world, 'Home')).toBeInTheDocument();
	expect(hasLeftTheApp()).toBe(false);
	const card = main(world).getByRole('listitem').filter({ hasText: 'Cycle Day 1' });
	await expect.element(card.getByText('Done', { exact: true })).toBeVisible();
}

Then(
	'finishing asks {string}, offering {string} or {string}',
	async (world: World, question: string, ...labels: string[]) => {
		const dialog = world.screen.getByRole('alertdialog', { name: question, exact: true });
		await expect.element(dialog).toBeVisible();
		for (const name of labels)
			await expect.element(dialog.getByRole('button', { name, exact: true })).toBeVisible();
	}
);

Then(
	'choosing {string} marks that Cycle Day done and goes to Home',
	async (world: World, name: string) => {
		const dialog = world.screen.getByRole('alertdialog');
		await dialog.getByRole('button', { name, exact: true }).click();
		await expectDoneOnHome(world);
	}
);

Then('Home shows that Cycle Day as done', expectDoneOnHome);

Then('no dialog is open', async (world: World) => {
	await expect.element(world.screen.getByRole('alertdialog')).not.toBeInTheDocument();
	await expect.element(world.screen.getByRole('dialog')).not.toBeInTheDocument();
});

Then('Home shows, not the Cycle Day page', async (world: World) => {
	await expect.element(title(world, 'Home')).toBeInTheDocument();
	expect(page.url.pathname).toBe('/');
});

Then(
	'the two Exercises are shown together, and a screen reader hears {string}',
	async (world: LoggingScreen, label: string) => {
		await expectOneCard(world, world.together, label);
	}
);

Then(
	'finishing fails with {string}: {string}',
	async (world: World, headline: string, text: string) => {
		const dialog = world.screen.getByRole('alertdialog', { name: headline, exact: true });
		await expect.element(dialog).toBeVisible();
		await expect.element(dialog).toHaveAccessibleDescription(text);
	}
);

When('the Owner dismisses the failed finish', async (world: World) => {
	await world.screen.getByRole('button', { name: 'OK' }).click();
});
