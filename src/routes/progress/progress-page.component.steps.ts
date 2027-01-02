import { Given, When } from 'quickpickle';
import { deviceTraining } from '#lib/device-store.js';
import { openPage, type TrainingScreen as World } from '#lib/testing/training-screen.js';

Given('the Owner finished no Lifting Session', async () => {
	const training = await deviceTraining();
	if (await training.hasFinished.read()) throw new Error('a Lifting Session is finished');
});

When('the Owner opens Progress', async (world: World) => {
	await openPage(world, '/progress');
});
