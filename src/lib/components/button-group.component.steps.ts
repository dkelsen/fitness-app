import { Given, Then, When } from 'quickpickle';
import {
	button,
	expectOnlyPressed,
	showButtonGroup,
	type ButtonGroupWorld
} from '#lib/testing/button-group-screen.js';

Given(
	'the choice {string} between {string} and {string}, set to {string}',
	(world: ButtonGroupWorld, label: string, first: string, second: string, chosen: string) =>
		showButtonGroup(world, label, [first, second], chosen)
);

When('the Owner picks the option {string}', async (world: ButtonGroupWorld, name: string) => {
	await button(world, name).click();
});

Then('only the option {string} is picked', (world: ButtonGroupWorld, name: string) =>
	expectOnlyPressed(world, name)
);
