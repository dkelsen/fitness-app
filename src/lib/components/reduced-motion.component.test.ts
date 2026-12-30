import { expect, it } from 'vitest';
import {
	changeName,
	discardDialog,
	editSheet,
	openExercisePage,
	openSettledEdit,
	type ExercisePageWorld
} from '../testing/exercise-page-screen.js';
import { back } from '../testing/fake-router.svelte.js';
import { collapse } from './motion.js';

it('Under reduced motion a row that leaves or comes back fades and does not slide its height', () => {
	expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);

	const row = document.createElement('div');
	row.style.height = '56px';
	document.body.append(row);
	const motion = collapse(row);
	const frames = [0, 0.5, 1]
		.map((t) => ('css' in motion && motion.css ? motion.css(t, 1 - t) : ''))
		.join(';');
	row.remove();

	expect(frames).toContain('opacity');
	expect(frames).not.toMatch(/height|padding|margin/);
});

it('Under reduced motion the edit sheet under "Discard changes?" does not fade in again', async () => {
	const world = {} as ExercisePageWorld;
	await openExercisePage(world, 'Leg Swing', 'quads');
	await openSettledEdit(world);
	await changeName(world, 'Leg Swing Wide');
	await back();

	await expect.element(discardDialog(world)).toBeVisible();
	await expect.element(editSheet(world)).toBeVisible();
	expect(getComputedStyle(editSheet(world).element()).animationName).toBe('none');
});
