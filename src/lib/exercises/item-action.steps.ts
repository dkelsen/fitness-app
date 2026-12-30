import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { closeProblem, currentProblem } from '#lib/problem/problem.svelte.js';
import {
	closeSnackbar,
	currentSnackbar,
	runSnackbarAction
} from '#lib/snackbar/snackbar.svelte.js';
import { shownAs, type ExerciseWorld } from '../testing/exercise-world.js';
import { itemAction, type ItemAction } from './item-action.js';

interface World extends ExerciseWorld {
	itemAction: ItemAction;
	ran: boolean;
}

When('the Owner uses the item action of {string}', async (world: World, name: string) => {
	closeSnackbar();
	closeProblem();
	world.itemAction = itemAction(world.exercises, await shownAs(world, name));
	world.ran = await world.itemAction.run();
});

Given('the Owner opened the item action of {string}', async (world: World, name: string) => {
	closeSnackbar();
	closeProblem();
	world.itemAction = itemAction(world.exercises, await shownAs(world, name));
});

When('the Owner runs that item action', async (world: World) => {
	world.ran = await world.itemAction.run();
});

When('the Owner undoes the item action', async () => {
	expect(currentSnackbar()?.action?.label).toBe('Undo');
	await runSnackbarAction();
});

Then('the Undo reported no problem', () => {
	expect(currentSnackbar()).toBeUndefined();
	expect(currentProblem()).toBeUndefined();
});

Then(
	/^the item action (Delete|Archive|Restore) ran, (marked|not marked) as dangerous$/,
	(world: World, label: string, marked: string) => {
		expect({ ...world.itemAction, run: undefined }).toMatchObject({
			label,
			danger: marked === 'marked'
		});
		expect(world.ran).toBe(true);
	}
);

Then('the item action did not run', (world: World) => {
	expect(world.ran).toBe(false);
});

Then('the app confirms {string}', (_world: World, text: string) => {
	expect(currentSnackbar()?.text).toBe(text);
});

Then(
	'the app explains {string}: {string}, and confirms nothing',
	(_world: World, headline: string, text: string) => {
		expect(currentProblem()).toEqual({ headline, text });
		expect(currentSnackbar()).toBeUndefined();
	}
);
