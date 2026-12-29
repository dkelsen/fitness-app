import { Given, When } from 'quickpickle';
import {
	finishDay,
	givenDayPlanned,
	logSets,
	openPage,
	placeOf,
	type TrainingScreen as World
} from '#lib/testing/training-screen.js';

Given('one finished Lifting Session', async () => {
	const [planned] = await givenDayPlanned('Push', [{ exercise: 'Cable Fly' }]);
	await logSets(planned, ['20 × 12']);
	await finishDay(await placeOf(1, 1));
});

When('the Owner opens History', async (world: World) => {
	await openPage(world, '/history');
});
