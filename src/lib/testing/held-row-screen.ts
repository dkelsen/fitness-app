import { expect, vi } from 'vitest';
import { commands } from 'vitest/browser';
import { devicePrograms } from '#lib/device-store.js';
import { boxOf, middleOf } from './measure.js';
import { holdPress, releasePress } from './press.js';
import { main, rowOf, rowTexts, type ProgramScreen } from './program-screen.js';

export interface HeldRowWorld extends ProgramScreen {
	start: number;
	pointerY: number;
	holding?: boolean;
}

export const handleOf = (world: HeldRowWorld, name: string) =>
	rowOf(world, name).getByRole('button', { name: `Reorder ${name}`, exact: true });

export const listOf = (world: HeldRowWorld) =>
	main(world).getByRole('list', { name: `Exercises in ${world.day}` });

export const indexOf = (world: HeldRowWorld, name: string) =>
	rowTexts(world).findIndex((text) => text.includes(name));

export async function savedNames(world: HeldRowWorld): Promise<string[]> {
	const programs = await devicePrograms();
	const [day] = (await programs.workoutDays(world.programId)).filter(
		(shown) => shown.name === world.day
	);
	return (await programs.prescriptions(day.id)).map((held) => held.exercise);
}

export async function untilSaved(world: HeldRowWorld) {
	await vi.waitFor(async () => {
		const names = await savedNames(world);
		if (!rowTexts(world).every((text, at) => text.includes(names[at])))
			throw new Error('the rows are not saved yet');
	});
}

export async function hold(world: HeldRowWorld, name: string) {
	const handle = handleOf(world, name);
	await expect.element(handle).toBeVisible();
	world.start = boxOf(rowOf(world, name).element()).top;
	world.pointerY = middleOf(boxOf(handle.element()));
	world.holding = true;
	await holdPress(handle);
}

export const slowRowMoves = () =>
	document.documentElement.style.setProperty('--motion-spatial-default', '1500ms');

export const restoreRowMoves = () =>
	document.documentElement.style.removeProperty('--motion-spatial-default');

export async function moveDownFromMenu(world: HeldRowWorld, name: string) {
	slowRowMoves();
	world.start = boxOf(rowOf(world, name).element()).top;
	await rowOf(world, name)
		.getByRole('button', { name: `More actions for ${name}`, exact: true })
		.click();
	await world.screen.getByRole('menuitem', { name: 'Move down', exact: true }).click();
}

export async function moveFingerTo(world: HeldRowWorld, y: number) {
	await commands.moveHeldBy(y - world.pointerY);
	world.pointerY = y;
}

export async function dragOnto(
	world: HeldRowWorld,
	name: string,
	other: string,
	edge: 'top' | 'bottom'
) {
	const handle = handleOf(world, name);
	await expect.element(handle).toBeVisible();
	const from = middleOf(boxOf(handle.element()));
	const to = boxOf(rowOf(world, other).element());
	await commands.dragBy(handle.selector, 0, (edge === 'top' ? to.top + 8 : to.bottom - 8) - from);
	const step = edge === 'top' ? -1 : 1;
	await vi.waitFor(() => {
		if (indexOf(world, name) !== indexOf(world, other) + step) throw new Error('not dropped yet');
	});
	await untilSaved(world);
}

export function inFront(world: HeldRowWorld, name: string, y: number): boolean {
	const row = rowOf(world, name).element();
	const box = boxOf(row);
	const hit = document.elementFromPoint(box.x + box.width / 2, y);
	return !!hit && row.contains(hit);
}

export async function letGo(world: HeldRowWorld) {
	if (!world.holding) return;
	world.holding = false;
	dispatchEvent(new PointerEvent('pointercancel'));
	await releasePress();
	await untilSaved(world);
}

export async function holdLower(world: HeldRowWorld, name: string, pixels: number) {
	const row = rowOf(world, name).element();
	await vi.waitFor(() => {
		if (row.getAnimations().length) throw new Error('the row still moves');
	});
	await new Promise((resolve) => setTimeout(resolve, 600));
	await hold(world, name);
	await moveFingerTo(world, world.pointerY + pixels);
}

export async function dragByHandleBelow(world: ProgramScreen, name: string, below: string) {
	const handle = rowOf(world, name).getByRole('button', { name: `Reorder ${name}`, exact: true });
	await expect.element(handle).toBeVisible();
	const from = handle.element().getBoundingClientRect();
	const to = rowOf(world, below).element().getBoundingClientRect();
	await commands.dragBy(handle.selector, 0, to.bottom - 8 - (from.top + from.height / 2));
}
