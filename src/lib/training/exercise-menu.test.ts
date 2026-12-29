import { describe, expect, it } from 'vitest';
import { canEditExerciseNote, exerciseMenu } from './exercise-menu.js';

const labels = (exercise: { exerciseNote: string; exerciseArchived: boolean }) =>
	exerciseMenu(exercise).map((item) => item.label);

it('the Exercise Note can change, but not when the Exercise is Archived', () => {
	expect(canEditExerciseNote({ exerciseArchived: false })).toBe(true);
	expect(canEditExerciseNote({ exerciseArchived: true })).toBe(false);
});

describe('the menu of an Exercise on the logging page', () => {
	it('offers "Add Exercise Note" while there is none, before "Swap Exercise"', () => {
		expect(labels({ exerciseNote: '', exerciseArchived: false })).toEqual([
			'Add Exercise Note',
			'Swap Exercise'
		]);
	});

	it('does not offer it when there is one', () => {
		expect(labels({ exerciseNote: 'Seat 4', exerciseArchived: false })).toEqual(['Swap Exercise']);
	});

	it('does not offer it for an Archived Exercise', () => {
		expect(labels({ exerciseNote: '', exerciseArchived: true })).toEqual(['Swap Exercise']);
	});
});
