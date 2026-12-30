import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import { expectNoBrowserPressLook, expectStateLayer, holdPress } from '../testing/press.js';
import ExerciseRow from './ExerciseRow.svelte';
import type { Exercise } from './exercises.js';
import type { MuscleKey } from './muscles.js';

interface World {
	row: RenderResult<typeof ExerciseRow>;
	name: string;
	opened: Exercise[];
	defaultPrevented?: boolean;
}

Given(
	/^a row for "([^"]*)", primary Muscle "([^"]*)", logged as (seconds held|weight × reps)$/,
	async (world: World, name: string, primaryMuscle: string, loggedAs: string) => {
		world.name = name;
		world.row = await render(ExerciseRow, {
			exercise: {
				id: `row-${name}`,
				name,
				primaryMuscle: primaryMuscle as MuscleKey,
				secondaryMuscles: [],
				timed: loggedAs === 'seconds held',
				archived: false,
				note: ''
			}
		});
	}
);

const link = (world: World) => world.row.getByRole('link');

async function loaded(world: World, name: string) {
	await expect
		.element(world.row.getByRole('button', { name: new RegExp(`^More actions for ${name}`) }))
		.toBeVisible();
}

Then('the row shows {string} and then {string}', async (world: World, ...lines: string[]) => {
	await loaded(world, lines[0]);
	expect([...link(world).element().children].map((line) => line.textContent?.trim())).toEqual(
		lines
	);
});

Then('the row says nothing about how the Exercise is logged', async (world: World) => {
	await loaded(world, world.name);
	const labels = [...world.row.container.querySelectorAll('[aria-label]')].map((element) =>
		element.getAttribute('aria-label')
	);
	expect([world.row.container.textContent, ...labels].join(' ')).not.toMatch(
		/timed|seconds|weight|reps/i
	);
});

Given('a row for {string} that opens in place', async (world: World, name: string) => {
	world.name = name;
	world.opened = [];
	world.row = await render(ExerciseRow, {
		exercise: {
			id: `row-${name}`,
			name,
			primaryMuscle: 'chest',
			secondaryMuscles: [],
			timed: false,
			archived: false,
			note: ''
		},
		onopen: (exercise: Exercise) => world.opened.push(exercise)
	});
	await loaded(world, name);
});

function clickRow(world: World, init: MouseEventInit = {}) {
	const stopNavigation = (event: Event) => {
		world.defaultPrevented = event.defaultPrevented;
		event.preventDefault();
	};
	addEventListener('click', stopNavigation, { once: true });
	link(world)
		.element()
		.dispatchEvent(
			new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init })
		);
}

const MODIFIER: Record<string, keyof MouseEventInit> = {
	Ctrl: 'ctrlKey',
	Meta: 'metaKey',
	Shift: 'shiftKey',
	Alt: 'altKey'
};

When('the Owner clicks the row', (world: World) => clickRow(world));

When('the Owner clicks the row with {word} held', (world: World, key: string) =>
	clickRow(world, { [MODIFIER[key]]: true })
);

Then('the row opened in place', (world: World) => {
	expect(world.opened.map((exercise) => exercise.name)).toEqual([world.name]);
	expect(world.defaultPrevented).toBe(true);
});

Then('the row did not open in place, and the link follows as normal', (world: World) => {
	expect(world.opened).toEqual([]);
	expect(world.defaultPrevented).toBe(false);
});

When('the Owner holds a press on the row', async (world: World & { press: Promise<void> }) => {
	await loaded(world, world.name);
	world.press = holdPress(link(world));
});

Then(
	'the row shows a state layer of its text colour at 10% while it is pressed',
	async (world: World & { press: Promise<void> }) => {
		await expectStateLayer(link(world).element(), world.press);
	}
);

Then('the row shows no browser tap highlight or text selection', (world: World) => {
	expectNoBrowserPressLook(link(world).element());
});

Then("the row's swipe action icon is an outline", async (world: World) => {
	await loaded(world, world.name);
	const icon = world.row.container.querySelector('.behind button svg')!;
	expect(getComputedStyle(icon).fill).toBe('none');
	expect(getComputedStyle(icon).stroke).not.toBe('none');
});
