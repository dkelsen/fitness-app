import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { closeSnackbar, currentSnackbar } from '#lib/snackbar/snackbar.svelte.js';
import { shownAs, type ExerciseWorld } from '../testing/exercise-world.js';
import { itemAction, type ItemAction } from './item-action.js';

interface World extends ExerciseWorld {
	itemAction: ItemAction;
	ran: boolean;
	beforeUndo?: number;
}

When('the Owner uses the item action of {string}', async (world: World, name: string) => {
	closeSnackbar();
	world.itemAction = itemAction(world.exercises, await shownAs(world, name));
	world.ran = await world.itemAction.run();
});

Given('the Owner opened the item action of {string}', async (world: World, name: string) => {
	closeSnackbar();
	world.itemAction = itemAction(world.exercises, await shownAs(world, name));
});

When('the Owner runs that item action', async (world: World) => {
	world.ran = await world.itemAction.run();
});

When('the Owner presses Undo in the snackbar', async (world: World) => {
	world.beforeUndo = currentSnackbar()?.id;
	await currentSnackbar()?.action?.run();
});

Then('the Undo reported no problem', (world: World) => {
	expect(currentSnackbar()?.id).toBe(world.beforeUndo);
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

Then('the snackbar says {string}', (_world: World, text: string) => {
	expect(currentSnackbar()?.text).toBe(text);
});
