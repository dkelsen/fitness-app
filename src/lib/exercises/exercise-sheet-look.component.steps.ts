import { Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { loggedAs, type ExerciseSheetWorld as World } from '../testing/exercise-sheet-screen.js';

Then(
	'the Exercise is logged as {string}, not {string}',
	async (world: World, chosen: string, other: string) => {
		await expect.element(loggedAs(world, chosen)).toHaveAttribute('aria-pressed', 'true');
		await expect.element(loggedAs(world, other)).toHaveAttribute('aria-pressed', 'false');
	}
);

When('the Owner chooses to log it as {string}', async (world: World, option: string) => {
	await loggedAs(world, option).click();
});
