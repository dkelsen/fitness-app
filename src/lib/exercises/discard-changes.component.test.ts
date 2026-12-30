import { expect, it } from 'vitest';
import {
	changeName,
	changeNameAndTapClose,
	discardDialog,
	editSheet,
	openExercisePage,
	openEdit,
	openSettledEdit,
	tapInDiscardDialog,
	type ExercisePageWorld
} from '../testing/exercise-page-screen.js';
import { expectDialogExit, expectSheetExit } from '../testing/expect-exit.js';
import { back } from '../testing/fake-router.svelte.js';
import { useFullMotion } from '../testing/full-motion.js';
import { colorOf, colorOfToken } from '../testing/measure.js';

async function onExercisePage(name: string, primaryMuscle: string) {
	const world = {} as ExercisePageWorld;
	await openExercisePage(world, name, primaryMuscle);
	return world;
}

const token = (name: string) =>
	getComputedStyle(document.documentElement).getPropertyValue(name).trim();

const motionOf = (element: Element) => {
	const style = getComputedStyle(element);
	return { duration: style.animationDuration, curve: style.animationTimingFunction };
};

it('"Discard changes?" grows open on the spatial curve, over a scrim that fades on the effects curve', async () => {
	await useFullMotion();
	const world = await onExercisePage('Leg Raise', 'abs');
	await openEdit(world);
	await changeNameAndTapClose(world, 'Leg Raise Hanging');

	const dialog = discardDialog(world);
	await expect.element(dialog).toBeVisible();
	expect(motionOf(dialog.element())).toEqual({
		duration: '0.5s',
		curve: token('--motion-spatial')
	});
	const scrim = dialog.element().previousElementSibling!;
	expect(motionOf(scrim)).toEqual({ duration: '0.2s', curve: token('--motion-effects') });
});

it('"Discard changes?" and its scrim leave with a 200 ms exit', async () => {
	await useFullMotion();
	const world = await onExercisePage('Leg Kick', 'quads');
	await openSettledEdit(world);
	await changeNameAndTapClose(world, 'Leg Kick Low');

	await tapInDiscardDialog(world, 'Keep editing');

	await expectDialogExit('Discard changes?', 200);
});

it('Back with changes asks "Discard changes?" over the edit sheet, which does not slide in again', async () => {
	await useFullMotion();
	const world = await onExercisePage('Leg Extension', 'quads');
	await openSettledEdit(world);
	await changeName(world, 'Leg Extension Single');

	await back();

	await expect.element(discardDialog(world)).toBeVisible();
	await expect.element(editSheet(world)).toBeVisible();
	expect(
		editSheet(world)
			.element()
			.getAnimations()
			.map((motion) => motion.playState)
	).toEqual([]);
});

it('Back with no changes closes the edit sheet with a 200 ms exit', async () => {
	await useFullMotion();
	const world = await onExercisePage('Leg Curl', 'hamstrings');
	await openSettledEdit(world);

	await back();

	await expectSheetExit('Edit Exercise', 200);
});

it('Discard closes the edit sheet with a 200 ms exit', async () => {
	await useFullMotion();
	const world = await onExercisePage('Leg Press', 'quads');
	await openSettledEdit(world);
	await changeNameAndTapClose(world, 'Leg Press Wide');

	await tapInDiscardDialog(world, 'Discard');

	await expectSheetExit('Edit Exercise', 200);
});

it('In "Discard changes?", Keep editing stays accent green and Discard is danger red', async () => {
	const world = await onExercisePage('Leg Extension', 'quads');
	await openEdit(world);
	await changeNameAndTapClose(world, 'Leg Extension Slow');

	const button = (label: string) =>
		discardDialog(world).getByRole('button', { name: label, exact: true });
	await expect.element(button('Keep editing')).toBeVisible();
	expect(colorOf(button('Keep editing').element())).toBe(colorOfToken('--accent'));
	expect(colorOf(button('Discard').element())).toBe(colorOfToken('--danger'));
});
