import { beforeEach, expect, it, vi } from 'vitest';
import { commands, page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { deviceExercises } from '../device-store.js';
import { main, openExercisePage, type ExercisePageWorld } from '../testing/exercise-page-screen.js';
import { idOnDevice, aliasOf } from '../testing/exercise-screens.js';
import { expectExit } from '../testing/expect-exit.js';
import { back } from '../testing/fake-router.svelte.js';
import { useFullMotion } from '../testing/full-motion.js';
import {
	addButton,
	deleteFromRowMenu,
	deleteWithItemAction,
	deleteWithItemActionAndWait,
	deletedSnackbar,
	expectNoUndoMessage,
	moreButton,
	openAddedWith,
	openAllWith,
	openRowMenu,
	rowLink,
	tapUndo,
	type ItemActionWorld
} from '../testing/item-action-screen.js';
import { placeOf, twoFrames } from '../testing/measure.js';
import { longPressByTouch } from '../testing/press.js';
import ExerciseRow from './ExerciseRow.svelte';

beforeEach(() => commands.emulateMotion('reduce'));

const newWorld = () => ({}) as ItemActionWorld;

async function onExercisePage(name: string) {
	const world = {} as ExercisePageWorld;
	await openExercisePage(world, name, 'quads');
	return world;
}

it('The ⋮ menu of a row at rest is not clipped by the row', async () => {
	const library = await deviceExercises();
	const added = await library.add({
		name: `Clip Squat ${crypto.randomUUID().slice(0, 8)}`,
		primaryMuscle: 'quads',
		secondaryMuscles: [],
		timed: false
	});
	if (!added.ok) throw new Error(added.problem);
	const exercise = (await library.find(added.id))!;
	const screen = await render(ExerciseRow, { exercise });
	const menu = screen.getByRole('menu');

	await screen.getByRole('button', { name: `More actions for ${exercise.name}` }).click();
	await expect.element(menu).toBeVisible();

	await Promise.all(
		menu
			.element()
			.getAnimations({ subtree: true })
			.map((animation) => animation.finished)
	);
	const row = screen.container.firstElementChild!.getBoundingClientRect();
	const itemBox = menu.getByRole('menuitem', { name: 'Delete' }).element().getBoundingClientRect();
	expect(itemBox.bottom).toBeGreaterThan(row.bottom);
	const shownAt = document
		.elementFromPoint(itemBox.x + itemBox.width / 2, itemBox.bottom - 4)
		?.closest('[role="menuitem"]')?.textContent;
	expect(shownAt).toContain('Delete');
});

it("The tooltip of a row's ⋮ shows in full, on a 412 px wide screen", async () => {
	await page.viewport(412, 915);
	const world = newWorld();
	await openAddedWith(world, 'Tip Squat');

	await expect.element(moreButton(world, 'Tip Squat')).toBeVisible();
	await longPressByTouch(moreButton(world, 'Tip Squat').element() as HTMLElement);

	const tip = () =>
		[...document.querySelectorAll<HTMLElement>('[data-tooltip]')].find(
			(element) => element.textContent?.trim() === 'More actions'
		);
	await expect.poll(() => tip()?.checkVisibility()).toBe(true);
	await twoFrames();
	const box = tip()!.getBoundingClientRect();
	expect(box.left, 'left edge').toBeGreaterThanOrEqual(0);
	expect(box.right, 'right edge').toBeLessThanOrEqual(innerWidth);
	expect(box.top, 'top edge').toBeGreaterThanOrEqual(0);
	expect(box.bottom, 'bottom edge').toBeLessThanOrEqual(innerHeight);
	const corners = [
		[box.left + 4, box.top + 4],
		[box.right - 4, box.top + 4],
		[box.left + 4, box.bottom - 4],
		[box.right - 4, box.bottom - 4]
	];
	tip()!.style.pointerEvents = 'auto';
	const shown = corners.map(([x, y]) => tip()!.contains(document.elementFromPoint(x, y)));
	tip()!.style.pointerEvents = '';
	expect(shown, 'each corner shows, not hidden by the row').toEqual([true, true, true, true]);
});

it('Back closes the ⋮ menu of a row with a 200 ms exit', async () => {
	await useFullMotion();
	const world = newWorld();
	await openAddedWith(world, 'Exit Squat');
	await openRowMenu(world, 'Exit Squat');

	await back();

	await expectExit(({ target }) => target.matches('[role="menu"]'), 200);
	await expect.element(moreButton(world, 'Exit Squat')).toHaveFocus();
});

it('The bar of an unused Exercise has Edit before Delete, and no ⋮ or Archive', async () => {
	const world = await onExercisePage('Hack Squat');
	const edit = main(world).getByRole('button', { name: 'Edit', exact: true });
	const del = main(world).getByRole('button', { name: 'Delete', exact: true });

	await expect.element(edit).toBeVisible();
	const editBox = edit.element().getBoundingClientRect();
	const delBox = del.element().getBoundingClientRect();
	expect(editBox.width).toBeGreaterThanOrEqual(48);
	expect(delBox.width).toBeGreaterThanOrEqual(48);
	expect(Math.abs(editBox.y - delBox.y)).toBeLessThan(2);
	expect(editBox.x).toBeLessThan(delBox.x);
	const heading = main(world).getByRole('heading', { level: 1 }).element().getBoundingClientRect();
	expect(editBox.y).toBeLessThan(heading.y);

	await expect.element(del).toBeVisible();
	for (const label of ['More actions', 'Archive']) {
		expect(world.screen.getByRole('button', { name: new RegExp(`^${label}`) }).elements()).toEqual(
			[]
		);
	}
});

it('The bar shows Edit and Delete as outline icons', async () => {
	const world = await onExercisePage('Outline Squat');

	for (const label of ['Edit', 'Delete']) {
		const button = main(world).getByRole('button', { name: label, exact: true });
		await expect.element(button).toBeVisible();
		const icon = getComputedStyle(button.element().querySelector('svg') as SVGElement);
		expect(icon.fill, label).toBe('none');
		expect(icon.stroke, label).not.toBe('none');
	}
});

it('The Undo message stays until the Owner acts, above the Add Exercise button', async () => {
	await useFullMotion();
	const world = newWorld();
	await openAllWith(world, 'Sissy Squat');

	await deleteWithItemActionAndWait(world, 4.5);

	await expect.element(deletedSnackbar(world).getByRole('button', { name: 'Undo' })).toBeVisible();
	await expect.element(deletedSnackbar(world)).toBeVisible();
	const message = deletedSnackbar(world).element().getBoundingClientRect();
	const button = addButton(world).element().getBoundingClientRect();
	const nav = world.screen
		.getByRole('navigation', { name: 'Main' })
		.element()
		.getBoundingClientRect();
	expect(message.bottom).toBeLessThanOrEqual(button.top);
	expect(message.bottom).toBeLessThanOrEqual(nav.top);
	expect(addButton(world).element().getAnimations()).toEqual([]);
});

const worstOverlap = (message: () => Element | null, button: () => Element) =>
	new Promise<number>((resolve) => {
		let worst = -Infinity;
		const asked = performance.now();
		let shownAt: number | undefined;
		const sample = () => {
			const shown = message();
			if (shown) {
				shownAt ??= performance.now();
				worst = Math.max(
					worst,
					shown.getBoundingClientRect().bottom - button().getBoundingClientRect().top
				);
			}
			const done =
				shownAt === undefined
					? performance.now() - asked >= 5000
					: performance.now() - shownAt >= 300;
			if (done) resolve(worst);
			else requestAnimationFrame(sample);
		};
		requestAnimationFrame(sample);
	});

it('The Undo message never covers the Add Exercise button while it comes in', async () => {
	await useFullMotion();
	const world = newWorld();
	await openAllWith(world, 'Sissy Squat');

	const overlap = worstOverlap(
		() => deletedSnackbar(world).query(),
		() => addButton(world).element()
	);
	await deleteWithItemAction(world);

	const worst = await overlap;
	expect(worst, 'the snackbar showed within 5 s').toBeGreaterThan(-Infinity);
	expect(worst).toBeLessThanOrEqual(0);
});

it('Undo brings the deleted Exercise back, and the Add Exercise button stays put', async () => {
	const world = newWorld();
	await openAllWith(world, 'Sissy Squat');
	await deleteWithItemAction(world);

	await tapUndo(world);

	await expectNoUndoMessage(world);
	expect(placeOf(addButton(world).element())).toEqual(world.fabBox);
	await vi.waitFor(async () =>
		expect(await idOnDevice(aliasOf(world, 'Sissy Squat'))).toBeDefined()
	);
});

async function topsOver(element: () => Element | null, ms: number): Promise<number[]> {
	const tops: number[] = [];
	const end = performance.now() + ms;
	while (performance.now() < end) {
		const top = element()?.getBoundingClientRect().top;
		if (top !== undefined && tops.at(-1) !== top) tops.push(top);
		await new Promise(requestAnimationFrame);
	}
	return tops;
}

async function expectMoveOverFrames(world: ItemActionWorld, name: string, way: 'up' | 'down') {
	const tops = await topsOver(() => rowLink(world, name).query(), 800);
	expect(tops.length, `tops ${tops.join(', ')}`).toBeGreaterThanOrEqual(3);
	const moved = tops.at(-1)! - tops[0];
	expect(way === 'up' ? moved < 0 : moved > 0, `tops ${tops.join(', ')}`).toBe(true);
}

it('The row below a deleted row moves up over several frames', async () => {
	await useFullMotion();
	const world = newWorld();
	await openAddedWith(world, 'Gap Squat 1', 'Gap Squat 2');

	await deleteFromRowMenu(world, 'Gap Squat 1');

	await expectMoveOverFrames(world, 'Gap Squat 2', 'up');
});

it('Undo makes room for the row again over several frames', async () => {
	await useFullMotion();
	const world = newWorld();
	await openAddedWith(world, 'Gap Squat 1', 'Gap Squat 2');
	await deleteFromRowMenu(world, 'Gap Squat 1');
	await expect.element(rowLink(world, 'Gap Squat 1')).not.toBeInTheDocument();
	await expect.element(deletedSnackbar(world).getByRole('button', { name: 'Undo' })).toBeVisible();

	await tapUndo(world);

	await expectMoveOverFrames(world, 'Gap Squat 2', 'down');
});
