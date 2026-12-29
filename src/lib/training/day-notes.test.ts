import { expect, it } from 'vitest';
import { noteOn, notesIn } from './day-notes.js';

const row = (fields: object) => ({ id: 'row', exerciseId: 'fly', ...fields });

const shownOf = (...rows: object[]) => noteOn(notesIn(rows.map(row)), 'fly');

it('shows the note that was written last, in any order of the rows', () => {
	const [earlier, later] = [
		{ sessionNote: 'Zero pain', notedAt: 1000 },
		{ sessionNote: 'A bit tight', notedAt: 2000 }
	];
	expect(shownOf(earlier, later)).toBe('A bit tight');
	expect(shownOf(later, earlier)).toBe('A bit tight');
});

it('chooses the same one of two notes from the same moment on each Device', () => {
	const [one, other] = [
		{ sessionNote: 'A bit tight', notedAt: 1000 },
		{ sessionNote: 'Zero pain', notedAt: 1000 }
	];
	expect(shownOf(one, other)).toBe(shownOf(other, one));
});

it('waits for the rest of a note that a sync brought in part', () => {
	const whole = { sessionNote: 'Zero pain', notedAt: 1000 };
	expect(shownOf(whole, { sessionNote: 'A bit tight' })).toBe('Zero pain');
	expect(shownOf(whole, { notedAt: 2000 })).toBe('Zero pain');
	expect(shownOf({ ...whole, exerciseId: undefined })).toBe('');
});
