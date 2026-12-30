import { it } from 'vitest';
import {
	expectAfterEllipsis,
	expectShownInside,
	sayOutcome
} from '../testing/snackbar-outcome-screen.js';

it('A name too long for two lines still shows "deleted" right after the ellipsis', async () => {
	await sayOutcome(
		'deleted',
		'Very long Exercise name that goes on and on past two lines of a phone-sized snackbar for sure'
	);

	expectShownInside('deleted');
	expectAfterEllipsis('deleted');
});
