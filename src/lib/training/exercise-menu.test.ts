import { describe, expect, it } from 'vitest';
import { canEditExerciseNote, exerciseMenu } from './exercise-menu.js';

const labels = (notes: { exerciseNote?: string; sessionNote?: string }, archived = false) =>
	exerciseMenu({ exerciseNote: '', sessionNote: '', ...notes, exerciseArchived: archived }).map(
		(item) => item.label
	);

it('the Exercise Note can change, but not when the Exercise is Archived', () => {
	expect(canEditExerciseNote({ exerciseArchived: false })).toBe(true);
	expect(canEditExerciseNote({ exerciseArchived: true })).toBe(false);
});

describe('the menu of an Exercise on the logging page', () => {
	it('offers to add both notes while there are none, before "Swap Exercise"', () => {
		expect(labels({})).toEqual(['Add Exercise Note', 'Add Session Note', 'Swap Exercise']);
	});

	it('does not offer "Add Exercise Note" when there is one', () => {
		expect(labels({ exerciseNote: 'Seat 4' })).toEqual(['Add Session Note', 'Swap Exercise']);
	});

	it('does not offer "Add Session Note" when there is one', () => {
		expect(labels({ sessionNote: 'Go heavier' })).toEqual(['Add Exercise Note', 'Swap Exercise']);
	});

	it('does not offer "Add Exercise Note" for an Archived Exercise', () => {
		expect(labels({}, true)).toEqual(['Add Session Note', 'Swap Exercise']);
	});
});
