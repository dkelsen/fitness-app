import { Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
	givenDayHolding,
	openProgramPage,
	rowOf,
	type ProgramScreen
} from '../testing/program-screen.js';

type World = ProgramScreen & { editing: string };

const dialog = (world: World) =>
	world.screen.getByRole('dialog', { name: world.editing, exact: true });
const field = (world: World, name: string) =>
	dialog(world).getByRole('textbox', { name: new RegExp(`(^| )${name}$`) });

Given(
	'the dialog for {string} is open, with {int} typed in {string} and {int} in {string}, and no error shown',
	async (world: World, name: string, first: number, at: string, second: number, to: string) => {
		await givenDayHolding(world, 'Push', [name]);
		await openProgramPage(world);
		await rowOf(world, name).getByRole('button', { name, exact: false }).first().click();
		world.editing = name;
		await expect.element(dialog(world)).toBeVisible();
		await field(world, at).fill(String(first));
		await userEvent.keyboard('{Enter}');
		await expect.element(field(world, to)).toHaveFocus();
		await expect.element(dialog(world)).toBeVisible();
		await field(world, to).fill(String(second));
		await userEvent.tab();
		await expect.element(dialog(world).getByRole('alert')).not.toBeInTheDocument();
	}
);

Given('the dialog for {string} is open', async (world: World, name: string) => {
	await givenDayHolding(world, 'Push', [name]);
	await openProgramPage(world);
	await rowOf(world, name).getByRole('button', { name, exact: false }).first().click();
	world.editing = name;
	await expect.element(dialog(world)).toBeVisible();
});

When('the Owner taps Save', async (world: World) => {
	await dialog(world).getByRole('button', { name: 'Save', exact: true }).click();
});

Then(
	'the dialog title is {string} and its subtitle is {string}',
	async (world: World, title: string, subtitle: string) => {
		world.editing = title;
		await expect.element(dialog(world)).toBeVisible();
		await expect.element(dialog(world).getByText(subtitle, { exact: true })).toBeVisible();
	}
);

Then('{string} shows {string}', async (world: World, name: string, problem: string) => {
	await expect.element(field(world, name)).toHaveAccessibleDescription(problem);
});

When('the Owner types {string} in {string}', async (world: World, typed: string, name: string) => {
	await field(world, name).click();
	await userEvent.keyboard(typed);
});

Then('the {string} field holds {string}', async (world: World, name: string, value: string) => {
	await expect.element(field(world, name)).toHaveValue(value);
});

When('the Owner taps the {string} stepper', async (world: World, name: string) => {
	const button = dialog(world).getByRole('button', { name, exact: true });
	await expect.element(button).toBeVisible();
	const target = button.element();
	const touch = { bubbles: true, cancelable: true, button: 0, pointerType: 'touch' };
	const down = new PointerEvent('pointerdown', touch);
	target.dispatchEvent(down);
	target.dispatchEvent(new PointerEvent('pointerup', touch));
	if (!down.defaultPrevented) target.focus();
	target.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
});

Then(
	'{string} holds {string} with the unit right after it',
	async (world: World, name: string, value: string) => {
		const input = field(world, name);
		await expect.element(input).toHaveValue(value);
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
			const numberEnd = area.left + area.width / 2 + context.measureText(value).width / 2;
			return Math.round(unit.getBoundingClientRect().left - numberEnd);
		};
		await expect.poll(gap).toBeGreaterThanOrEqual(0);
		await expect.poll(gap).toBeLessThanOrEqual(8);
	}
);

When('the Owner leaves the field', async () => {
	await userEvent.tab();
});
