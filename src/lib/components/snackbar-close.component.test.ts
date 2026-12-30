import { it } from 'vitest';
import { page } from 'vitest/browser';
import { expectExit } from '../testing/expect-exit.js';
import { useFullMotion } from '../testing/full-motion.js';
import { saySettled, stage, type World } from '../testing/shell-stage-screen.js';

it('✕ closes the snackbar with a 200 ms exit', async () => {
	await useFullMotion();
	const world = {} as World;
	await stage(world, false);
	await saySettled(world, 'Row One deleted');

	await page.getByRole('button', { name: 'Close message' }).click();

	await expectExit(
		({ target }) =>
			target.matches('.snackbar') && !!target.querySelector('[aria-label="Close message"]'),
		200
	);
});
