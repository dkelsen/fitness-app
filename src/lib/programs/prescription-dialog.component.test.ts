import { expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
	dialog,
	field,
	openPrescription,
	openPrescriptionWatchingItFadeIn,
	tapStepper,
	type DialogWorld
} from '../testing/prescription-dialog-screen.js';
import { givenDayHolding, openProgramPage } from '../testing/program-screen.js';

async function onPush(name: string) {
	const world = {} as DialogWorld;
	await givenDayHolding(world, 'Push', [name]);
	await openProgramPage(world);
	return world;
}

async function expectTitleAndSubtitle(name: string, subtitle: string) {
	const world = await onPush(name);

	await openPrescriptionWatchingItFadeIn(world, name);

	await expect.element(dialog(world)).toBeVisible();
	await expect.element(dialog(world).getByText(subtitle, { exact: true })).toBeVisible();
}

it('The title and subtitle | "Barbell Bench Press" | "Chest" |', () =>
	expectTitleAndSubtitle('Barbell Bench Press', 'Chest'));

it('The title and subtitle | "Plank" | "Core · Seconds held" |', () =>
	expectTitleAndSubtitle('Plank', 'Core · Seconds held'));

it('The unit follows the number when a stepper changes its digit count', async () => {
	const world = await onPush('Barbell Bench Press');
	await openPrescription(world, 'Barbell Bench Press');

	await field(world, 'from').click();
	await userEvent.keyboard('9');
	await tapStepper(world, 'More Reps from');

	const input = field(world, 'from');
	await expect.element(input).toHaveValue('10');
	const gap = () => {
		const area = input.element().getBoundingClientRect();
		const middle = (area.top + area.bottom) / 2;
		const unit = dialog(world)
			.getByText('reps', { exact: true })
			.elements()
			.find((element) => {
				const box = element.getBoundingClientRect();
				return box.top < middle && box.bottom > middle;
			});
		if (!unit) return Number.NaN;
		const context = document.createElement('canvas').getContext('2d')!;
		context.font = getComputedStyle(input.element()).font;
		const numberEnd = area.left + area.width / 2 + context.measureText('10').width / 2;
		return Math.round(unit.getBoundingClientRect().left - numberEnd);
	};
	await expect.poll(gap).toBeGreaterThanOrEqual(0);
	await expect.poll(gap).toBeLessThanOrEqual(8);
});
