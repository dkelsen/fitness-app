import { describe, expect, it } from 'vitest';
import { exerciseMenu } from './exercise-menu.js';

const run = () => undefined;
const labels = (exercise: { exerciseNote: string; exerciseArchived: boolean }) =>
	exerciseMenu(exercise, { addExerciseNote: run }).map((item) => item.label);

describe('the menu of an Exercise on the logging page', () => {
	it('offers "Add Exercise Note" while there is none', () => {
		expect(labels({ exerciseNote: '', exerciseArchived: false })).toEqual(['Add Exercise Note']);
	});

	it('does not offer it when there is one', () => {
		expect(labels({ exerciseNote: 'Seat 4', exerciseArchived: false })).toEqual([]);
	});

	it('does not offer it for an Archived Exercise', () => {
		expect(labels({ exerciseNote: '', exerciseArchived: true })).toEqual([]);
	});
});
