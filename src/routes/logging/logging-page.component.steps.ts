import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { page as browser } from 'vitest/browser';
import { devicePrograms, deviceTraining } from '#lib/device-store.js';
import {
	givenDayPlanned,
	openLoggingPage,
	openPage,
	placeOf,
	setBox,
	type TrainingScreen as World
} from '#lib/testing/training-screen.js';

type LoggingScreen = World & { together: string[] };

const main = (world: World) => world.screen.getByRole('main');

Given(
	'{string} plans {string} and {string} as a Superset',
	async (world: LoggingScreen, name: string, ...exercises: string[]) => {
		const [upper, lower] = await givenDayPlanned(
			name,
			exercises.map((exercise) => ({ exercise }))
		);
		const joined = await (await devicePrograms()).joinSuperset(upper.id, lower.id);
		if (!joined.ok) throw new Error(`could not join ${name}: ${joined.problem}`);
		world.together = exercises;
	}
);

Given(
	'a screen {int} pixels wide and {string} with the Set {string} logged',
	async (_world: World, width: number, name: string, text: string) => {
		await browser.viewport(width, 800);
		const [planned] = await givenDayPlanned(name, [{ exercise: 'Barbell Bench Press' }]);
		const [weight, count] = text.split(' × ');
		const set = { prescriptionId: planned.id, number: 1, weight, count };
		const logged = await (await deviceTraining()).log(await placeOf(1, 1), set);
		if (!logged.ok) throw new Error(`could not log ${text}: ${logged.problem}`);
	}
);

When('the Owner starts {string}', async (world: World, name: string) => {
	await openPage(world, '/');
	const card = main(world).getByRole('listitem').filter({ hasText: name }).first();
	await card.getByRole('link', { name: 'Start', exact: true }).click();
});

When('the Owner opens the logging page', async (world: World) => {
	await openLoggingPage(world);
});

Then(
	'one card holds both, and a screen reader hears {string}',
	async (world: LoggingScreen, label: string) => {
		const cards = main(world).getByRole('list', { name: 'Exercises' }).getByRole('listitem');
		const [upper, lower] = world.together;
		const both = cards.filter({ hasText: upper }).filter({ hasText: lower });
		await expect.element(both).toBeVisible();
		await expect.element(both.getByRole('group', { name: label, exact: true })).toBeInTheDocument();
	}
);

Then(
	"the page doesn't scroll sideways and {string} is not cut off",
	async (world: World, text: string) => {
		await expect.element(setBox(world, 1)).toHaveTextContent(text);
		const box = setBox(world, 1).element();
		const scroller = document.getElementById('page-scroll')!;
		expect(scroller.scrollWidth).toBeLessThanOrEqual(scroller.clientWidth);
		expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth);
		const range = document.createRange();
		range.selectNodeContents(box);
		const words = range.getBoundingClientRect();
		const edges = box.getBoundingClientRect();
		expect(words.left).toBeGreaterThanOrEqual(edges.left);
		expect(words.right).toBeLessThanOrEqual(edges.right);
		expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
	}
);
