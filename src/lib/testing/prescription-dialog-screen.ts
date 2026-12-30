import { expect } from 'vitest';
import { commands } from 'vitest/browser';
import { rowOf, type ProgramScreen } from './program-screen.js';

export type DialogWorld = ProgramScreen & { editing: string };

export const dialog = (world: DialogWorld) =>
	world.screen.getByRole('dialog', { name: world.editing, exact: true });

export const field = (world: DialogWorld, name: string) =>
	dialog(world).getByRole('textbox', { name: new RegExp(`(^| )${name}$`) });

export async function openPrescription(world: DialogWorld, name: string) {
	await rowOf(world, name).getByRole('button', { name, exact: false }).first().click();
	world.editing = name;
	await expect.element(dialog(world)).toBeVisible();
}

export async function tapStepper(world: DialogWorld, name: string) {
	const button = dialog(world).getByRole('button', { name, exact: true });
	await expect.element(button).toBeVisible();
	await commands.tap(button.selector);
}

export function shownOpacity(element: Element | null): number {
	let shown = 1;
	for (let at = element; at; at = at.parentElement) shown *= Number(getComputedStyle(at).opacity);
	return shown;
}

export async function openPrescriptionWatchingItFadeIn(world: DialogWorld, name: string) {
	const root = document.documentElement.style;
	root.setProperty('--motion-full-screen-enter-duration', '1500ms');
	await commands.emulateMotion('no-preference');
	try {
		await rowOf(world, name).getByRole('button', { name, exact: false }).first().click();
		world.editing = name;
		await expect.element(dialog(world)).toBeInTheDocument();
		const input = () => dialog(world).element().querySelector('input');
		expect(shownOpacity(input())).toBe(0);
		await Promise.all(
			dialog(world)
				.element()
				.getAnimations({ subtree: true })
				.map((run) => run.finished)
		);
		expect(shownOpacity(input())).toBe(1);
	} finally {
		root.removeProperty('--motion-full-screen-enter-duration');
		await commands.emulateMotion('reduce');
	}
}
