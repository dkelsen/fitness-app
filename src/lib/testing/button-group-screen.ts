import { expect } from 'vitest';
import { render, type RenderResult } from 'vitest-browser-svelte';
import ButtonGroup from '../components/ButtonGroup.svelte';

export interface ButtonGroupWorld {
	screen: RenderResult<typeof ButtonGroup>;
	label: string;
}

export const group = (world: ButtonGroupWorld) =>
	world.screen.getByRole('group', { name: world.label });
export const button = (world: ButtonGroupWorld, name: string) =>
	group(world).getByRole('button', { name, exact: true });
export const buttons = (world: ButtonGroupWorld) => group(world).getByRole('button').elements();

export async function showButtonGroup(
	world: ButtonGroupWorld,
	label: string,
	[first, second]: [string, string],
	pressed: string
) {
	world.label = label;
	world.screen = await render(ButtonGroup, {
		label,
		options: [
			{ value: first, label: first },
			{ value: second, label: second }
		],
		value: pressed
	});
	await expect.element(group(world)).toBeVisible();
}

export async function expectOnlyPressed(world: ButtonGroupWorld, name: string) {
	await expect.element(button(world, name)).toHaveAttribute('aria-pressed', 'true');
	const pressed = buttons(world).filter((each) => each.getAttribute('aria-pressed') === 'true');
	expect(pressed.map((each) => each.textContent?.trim())).toEqual([name]);
}
