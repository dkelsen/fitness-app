import { expect, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import ExerciseDialog from '../exercises/ExerciseDialog.svelte';
import type { MuscleKey } from '../exercises/muscles.js';
import { expectExit } from './expect-exit.js';
import { boxOf, nextFrame } from './measure.js';
import { labelOf } from './motion-recorder.js';
import { handle, sheet } from './sheet-locators.js';

export async function editExercise(name: string, primaryMuscle?: MuscleKey) {
	await render(ExerciseDialog, {
		editing: {
			id: 'muscle-sheet',
			name,
			primaryMuscle,
			secondaryMuscles: [],
			timed: false,
			archived: false,
			note: ''
		},
		exercises: [],
		onsave: vi.fn(() => Promise.resolve(undefined))
	});
}

export async function settled(name: string) {
	await expect.element(sheet(name)).toBeVisible();
	const element = sheet(name).element();
	await Promise.all(element.getAnimations({ subtree: true }).map((motion) => motion.finished));
}

export async function openSettledSheet(name: string) {
	await page.getByRole('button', { name: new RegExp(`^${name}`) }).click();
	await settled(name);
}

export async function pressEnterOnHandleTwice() {
	handle('Primary Muscle').element().focus();
	await userEvent.keyboard('{Enter}');
	await expect.element(handle('Primary Muscle')).toHaveAccessibleName('Close sheet');
	await userEvent.keyboard('{Enter}');
}

export async function expectSlidesDownAndScrimFades(name: string, ms: number) {
	const isSheet = (element: Element | null) =>
		!!element?.matches('[role="dialog"]') && labelOf(element) === name;
	await Promise.all([
		expectExit(({ target, props }) => isSheet(target) && props.includes('transform'), ms),
		expectExit(
			({ nextWhenStarted, props }) => isSheet(nextWhenStarted) && props.includes('opacity'),
			ms
		)
	]);
}

export const muscle = (name: string) =>
	sheet('Primary Muscle').getByRole('radio', { name, exact: true });

export function listOf(name: string): Element {
	let element: Element | null = sheet(name).getByRole('radiogroup').element();
	while (element && element.scrollHeight <= element.clientHeight) element = element.parentElement;
	if (!element) throw new Error(`The ${name} sheet has no list that scrolls`);
	return element;
}

export async function dragUpHoldAndLetGo(name: string, pixels: number) {
	const row = () => boxOf(muscle(name).element().closest('label')!).top;
	await commands.dragAndHold(muscle(name).selector, -pixels);
	await nextFrame();
	const box = boxOf(sheet('Primary Muscle').element());
	const held = { height: box.height, bottom: box.bottom };
	const tops = [row()];
	await commands.pressUp();
	const start = performance.now();
	const moving = () =>
		sheet('Primary Muscle').element().getAnimations({ subtree: true }).length > 0;
	while (performance.now() - start < 1500 && (tops.length < 6 || moving())) {
		tops.push(row());
		await nextFrame();
	}
	return { held, tops };
}

export function expectFullHeight(name: string) {
	const box = boxOf(sheet(name).element());
	expect(box.bottom).toBeCloseTo(innerHeight, 0);
	expect(box.height).toBeGreaterThan(innerHeight * 0.8);
}
