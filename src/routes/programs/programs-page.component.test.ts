import { expect, it } from 'vitest';
import { boxOf, middleOf } from '#lib/testing/measure.js';
import {
	addProgram,
	main,
	openPrograms,
	type ProgramsWorld
} from '#lib/testing/programs-page-screen.js';

it('A row whose name wraps keeps ⋮ centred', async () => {
	const name = 'Upper Lower Strength And Hypertrophy Block For The Winter Months';
	await addProgram(name, 1, 4);
	const world = {} as ProgramsWorld;
	await openPrograms(world);

	const link = main(world).getByRole('link', { name: new RegExp(`^${name}`) });
	await expect.element(link).toBeVisible();
	const row = boxOf(link.element());
	expect(row.height).toBeGreaterThanOrEqual(88);
	const more = main(world).getByRole('button', { name: `More actions for ${name}`, exact: true });
	expect(Math.abs(middleOf(boxOf(more.element())) - middleOf(row))).toBeLessThanOrEqual(1);
});
