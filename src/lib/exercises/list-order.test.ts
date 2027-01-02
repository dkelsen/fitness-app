import { describe, expect, it } from 'vitest';
import { addedByYou, allExercises, archivedExercises, byPrimaryMuscle } from './browse.js';
import { byFirstLetter, type Exercise } from './exercises.js';
import type { MuscleKey } from './muscles.js';
import { searchExercises, searchInList } from './search.js';

let next = 0;
function exercise(name: string, primaryMuscle: MuscleKey = 'quads', archived = false): Exercise {
	next++;
	return {
		id: `0193b3a0-0000-7000-8000-${String(next).padStart(12, '0')}`,
		name,
		primaryMuscle,
		secondaryMuscles: [],
		timed: false,
		archived,
		note: ''
	};
}

const names = (list: readonly Exercise[]) => list.map((e) => e.name);

const zToA = [exercise('Zercher Squat'), exercise('Belt Squat'), exercise('Air Squat')];
const zToAWithArchived = [...zToA, exercise('Old Squat', 'quads', true)];

describe('functions that take the A–Z list keep the order they are given', () => {
	it('byFirstLetter', () => {
		expect(byFirstLetter(zToA).map(([letter, list]) => [letter, names(list)])).toEqual([
			['Z', ['Zercher Squat']],
			['B', ['Belt Squat']],
			['A', ['Air Squat']]
		]);
	});

	it('byPrimaryMuscle', () => {
		expect(byPrimaryMuscle(zToA, 'Legs').map(([muscle, list]) => [muscle, names(list)])).toEqual([
			['quads', ['Zercher Squat', 'Belt Squat', 'Air Squat']]
		]);
	});

	it.each([
		['allExercises', allExercises],
		['addedByYou', addedByYou]
	])('%s', (_name, page) => {
		expect(names(page(zToAWithArchived))).toEqual(['Zercher Squat', 'Belt Squat', 'Air Squat']);
	});

	it('archivedExercises', () => {
		const archived = [
			exercise('Zercher Squat', 'quads', true),
			exercise('Air Squat', 'quads', true)
		];
		expect(names(archivedExercises(archived))).toEqual(['Zercher Squat', 'Air Squat']);
	});
});

it('byFirstLetter puts "#" names and number names under one "#" header', () => {
	const list = [exercise('#1 Curl'), exercise('45° Calf Raise'), exercise('Air Squat')];

	expect(byFirstLetter(list).map(([letter, group]) => [letter, names(group)])).toEqual([
		['A', ['Air Squat']],
		['#', ['#1 Curl', '45° Calf Raise']]
	]);
});

it.each([
	['A', ['Az', 'Ǻ']],
	['A', ['Ad', 'Æb', 'ǽc', 'Af']],
	['O', ['Od', 'Œb', 'Of']],
	['O', ['Oa', 'Øb', 'Oc']],
	['L', ['La', 'Łb', 'Lc']],
	['D', ['Da', 'Đb', 'ǅ', 'Dz']],
	['S', ['Sr', 'ß', 'St']],
	['F', ['Fa', 'ﬁb', 'Fz']],
	['Þ', ['Þa', 'þb']],
	['𝛑', ['𝛑a', '𝛑b']]
])('byFirstLetter puts the names that sort as "%s" under one header', (header, sorted) => {
	const list = sorted.toSorted((a, b) => a.localeCompare(b, 'en')).map((name) => exercise(name));

	expect(byFirstLetter(list).map(([letter, group]) => [letter, names(group)])).toEqual([
		[header, names(list)]
	]);
});

it('byFirstLetter gives each letter one header, in list order', () => {
	const list = ['Az', 'Æb', 'Ba', 'Oa', 'Œb', 'Pa', 'Za', 'Þ', '1 Curl']
		.toSorted((a, b) => a.localeCompare(b, 'en'))
		.map((name) => exercise(name));

	expect(byFirstLetter(list).map(([letter]) => letter)).toEqual([
		'A',
		'B',
		'O',
		'P',
		'Z',
		'Þ',
		'#'
	]);
});

describe('search sorts its matches itself', () => {
	it('ranks matches of the same tier A–Z, whatever order they come in', () => {
		const list = [
			exercise('Squat Zercher'),
			exercise('Squat Belt'),
			exercise('Air Squat', 'quads', true),
			exercise('Squat Air')
		];
		expect(names(searchExercises(list, 'squat').found)).toEqual([
			'Squat Air',
			'Squat Belt',
			'Squat Zercher'
		]);
	});

	it('keeps the A–Z order of search in each part of a page search', () => {
		const list = [exercise('Squat Zercher', 'quads'), exercise('Squat Air', 'chest')];
		expect(searchInList(list, 'squat', (e) => e.primaryMuscle === 'quads')).toMatchObject({
			here: [{ name: 'Squat Zercher' }],
			elsewhere: [{ name: 'Squat Air' }]
		});
	});
});
