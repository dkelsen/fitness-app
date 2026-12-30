import { it, onTestFinished } from 'vitest';
import {
	closeSearch,
	expectAboveScreenBottom,
	expectBeforeFabInFocusOrder,
	expectEndsAboveFab,
	expectNeverCoveredFab,
	expectNeverMoved,
	expectSideMargins,
	openAndCloseAddDialog,
	resetSnackbarGap,
	saySettled,
	setSnackbarGap,
	stage,
	type World
} from '../testing/shell-stage-screen.js';

async function onPageWithFab(searching = false) {
	const world = {} as World;
	await stage(world, searching);
	return world;
}

it('A snackbar shown in search moves above the FAB that appears when search closes', async () => {
	const world = await onPageWithFab(true);
	await saySettled(world, 'Row One deleted');
	await expectAboveScreenBottom(8);

	await closeSearch(world);

	await expectNeverCoveredFab(world);
	await expectEndsAboveFab();
	expectBeforeFabInFocusOrder();
});

it('A snackbar stays in its place while the add dialog opens over it and closes', async () => {
	const world = await onPageWithFab();
	await saySettled(world, 'Row One deleted');

	await openAndCloseAddDialog(world);

	expectNeverMoved(world);
});

it("The snackbar takes its side margins from the shell's snackbar gap, not a fixed number", async () => {
	const world = await onPageWithFab();
	onTestFinished(() => {
		resetSnackbarGap();
	});
	setSnackbarGap(12);

	await saySettled(world, 'Row One deleted');

	await expectSideMargins(12);
});
