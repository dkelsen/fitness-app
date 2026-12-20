import { Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import ExerciseRow from './ExerciseRow.svelte';
import type { MuscleKey } from './muscles.js';

interface World {
	row: RenderResult<typeof ExerciseRow>;
}

Given(
	/^a row for "([^"]*)", primary Muscle "([^"]*)", logged as (seconds held|weight × reps)$/,
	async (world: World, name: string, primaryMuscle: string, loggedAs: string) => {
		world.row = await render(ExerciseRow, {
			exercise: {
				id: `row-${name}`,
				name,
				primaryMuscle: primaryMuscle as MuscleKey,
				secondaryMuscles: [],
				timed: loggedAs === 'seconds held',
				archived: false
			}
		});
	}
);

const link = (world: World) => world.row.getByRole('link');

Then('the row shows {string} and then {string}', async (world: World, ...lines: string[]) => {
	await expect.element(link(world)).toBeVisible();
	expect([...link(world).element().children].map((line) => line.textContent?.trim())).toEqual(
		lines
	);
});

Then('the row says nothing about how the Exercise is logged', async (world: World) => {
	await expect.element(link(world)).toBeVisible();
	expect(world.row.container.textContent).not.toMatch(/timed|seconds|weight|reps/i);
});
