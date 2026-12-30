import { expect, it } from 'vitest';
import { boxOf } from '#lib/testing/measure.js';
import { cardOf, givenAllNotes, PLAN, type NoteScreen } from '#lib/testing/notes-screen.js';
import { openLoggingPage } from '#lib/testing/training-screen.js';

it("Both notes and last session's note", async () => {
	const world = {} as NoteScreen;
	await givenAllNotes(world, 'Barbell Bench Press', PLAN, [
		'Ring finger on the knurl',
		'Left shoulder tight',
		'Stay at 80'
	]);

	await openLoggingPage(world);

	const card = cardOf(world);
	await expect
		.element(card.getByText('6–8 reps · Ring finger on the knurl', { exact: true }))
		.toBeVisible();
	await expect
		.element(card.getByRole('button', { name: 'Session Note', exact: true }))
		.toBeVisible();
	const note = card.getByText('Stay at 80', { exact: true });
	await expect.element(note).toBeVisible();
	const boxes = card.getByRole('group', { name: /^Sets of / });
	expect(boxOf(note.element()).top).toBeGreaterThanOrEqual(boxOf(boxes.element()).bottom);
	expect(card.element().textContent).not.toContain('Left shoulder tight');
});
