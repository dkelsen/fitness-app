// Search in the Exercise module: abbreviations, prefixes, one typo, ranking and Archived last.
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { openStore } from '#lib/sync/store.js';
import { EXERCISE, exerciseLibrary, type Exercise } from './exercises.js';
import {
	closeMatchTag,
	closeMatches,
	oneEditApart,
	searchExercises,
	searchInList
} from './search.js';

const exercise = (name: string, archived = false): Exercise => ({
	id: name,
	name,
	primaryMuscle: 'chest',
	secondaryMuscles: [],
	timed: false,
	archived
});

const names = (list: readonly Exercise[]) => list.map((e) => e.name);

describe('searchExercises', () => {
	const library = [
		'Barbell Bench Press',
		'Dumbbell Bench Press',
		'Incline Dumbbell Bench Press',
		'Cable Fly',
		'Barbell Squat'
	].map((name) => exercise(name));

	it.each([
		{ query: 'cable', expected: ['Cable Fly'] },
		{ query: 'CABLE fly', expected: ['Cable Fly'] },
		{ query: 'dumb', expected: ['Dumbbell Bench Press', 'Incline Dumbbell Bench Press'] },
		{ query: 'bench dumb', expected: ['Dumbbell Bench Press', 'Incline Dumbbell Bench Press'] },
		{ query: 'barbell fly', expected: [] },
		{ query: 'nch', expected: [] },
		{ query: '', expected: [] },
		{ query: '   ', expected: [] }
	])('every word of $query must start a word of the name', ({ query, expected }) => {
		expect(names(searchExercises(library, query).found)).toEqual(expected);
	});

	describe('abbreviations', () => {
		const library = [
			'Barbell Overhead Press',
			'Dumbbell Bench Press',
			'Barbell Bench Press',
			'Kettlebell Swing',
			'Barbell Romanian Deadlift',
			'Barbell Stiff-Leg Deadlift',
			'Single-Arm Dumbbell Row',
			'Single-Leg Leg Press',
			'Sled Push',
			'Barbell Deadlift',
			'Close-Grip Barbell Bench Press',
			'Bodyweight Squat',
			'Bulgarian Split Squat',
			'Glute-Ham Raise',
			'Wide-Grip Lat Pulldown',
			'Leg Press'
		].map((name) => exercise(name));

		it.each([
			{ query: 'db bench', expected: ['Dumbbell Bench Press'] },
			{ query: 'bb BENCH', expected: ['Barbell Bench Press', 'Close-Grip Barbell Bench Press'] },
			{ query: 'kb', expected: ['Kettlebell Swing'] },
			{ query: 'ohp', expected: ['Barbell Overhead Press'] },
			{ query: 'bb oh', expected: ['Barbell Overhead Press'] },
			{ query: 'rdl', expected: ['Barbell Romanian Deadlift'] },
			{ query: 'sldl', expected: ['Barbell Stiff-Leg Deadlift'] },
			{ query: 'sa db row', expected: ['Single-Arm Dumbbell Row'] },
			{ query: 'sl', expected: ['Single-Leg Leg Press'] },
			{ query: 'sle', expected: ['Sled Push'] },
			{
				query: 'dl',
				expected: ['Barbell Deadlift', 'Barbell Romanian Deadlift', 'Barbell Stiff-Leg Deadlift']
			},
			{
				query: 'bp',
				expected: ['Barbell Bench Press', 'Close-Grip Barbell Bench Press', 'Dumbbell Bench Press']
			},
			{ query: 'cgbp', expected: ['Close-Grip Barbell Bench Press'] },
			{ query: 'cg bench', expected: ['Close-Grip Barbell Bench Press'] },
			{ query: 'wg', expected: ['Wide-Grip Lat Pulldown'] },
			{ query: 'bw squat', expected: ['Bodyweight Squat'] },
			{ query: 'bss', expected: ['Bulgarian Split Squat'] },
			{ query: 'ghr', expected: ['Glute-Ham Raise'] },
			{ query: 'lp', expected: ['Leg Press', 'Single-Leg Leg Press'] }
		])('expands $query before matching', ({ query, expected }) => {
			expect(names(searchExercises(library, query).found)).toEqual(expected);
		});
	});

	describe('one typo', () => {
		const library = [
			'Dumbbell Bench Press',
			'Cable Fly',
			'Barbell Row',
			'Leg Curl',
			'Leg Press'
		].map((name) => exercise(name));

		it.each([
			{ why: 'two letters swapped', query: 'benhc', expected: ['Dumbbell Bench Press'] },
			{ why: 'a wrong letter', query: 'bemch', expected: ['Dumbbell Bench Press'] },
			{ why: 'a missing letter', query: 'bnch', expected: ['Dumbbell Bench Press'] },
			{ why: 'an extra letter', query: 'benchh', expected: ['Dumbbell Bench Press'] },
			{ why: 'a wrong last letter', query: 'cabld', expected: ['Cable Fly'] },
			{ why: 'a missing last letter', query: 'cabe', expected: ['Cable Fly'] },
			{ why: 'a wrong first letter', query: 'xable', expected: ['Cable Fly'] },
			{ why: 'the first two letters swapped', query: 'acble', expected: ['Cable Fly'] },
			{ why: 'the last two letters swapped', query: 'cabel', expected: ['Cable Fly'] },
			{ why: 'a missing first letter', query: 'able', expected: ['Cable Fly'] },
			{ why: 'an extra first letter', query: 'ccable', expected: ['Cable Fly'] },
			{
				why: 'a typo in one word of two',
				query: 'dumbbell bemch',
				expected: ['Dumbbell Bench Press']
			},
			{ why: 'two typos in one word', query: 'bmech', expected: [] },
			{ why: 'two missing letters', query: 'bnh', expected: [] },
			{ why: 'two extra letters', query: 'benchxx', expected: [] },
			{ why: 'a swap far apart', query: 'hencb', expected: [] },
			{ why: 'a swap and a wrong letter', query: 'ebnxh', expected: [] },
			{ why: 'a typo in a 3-letter word', query: 'flx', expected: [] },
			{ why: 'a missing letter in a 3-letter word', query: 'lg', expected: [] },
			{ why: 'a typo in a 3-letter word with a 4-letter one', query: 'rpw barbell', expected: [] },
			{ why: 'a typo in a 4-letter word', query: 'cutl', expected: ['Leg Curl'] },
			{ why: 'a typo on a whole word, not a part of one', query: 'dumbel', expected: [] }
		])('$why: $query', ({ query, expected }) => {
			expect(names(searchExercises(library, query).found)).toEqual(expected);
		});
	});

	it('ranks names that start with the query, then prefix matches, then typos, A–Z in each', () => {
		const library = [
			'Seated Leg Curl',
			'Leg Kurl',
			'leg Curls',
			'Lying Leg Curl',
			'Banded Leg Kurl',
			'Leg Curl Machine',
			'Leg Press',
			'Leg Curl'
		].map((name) => exercise(name));

		expect(names(searchExercises(library, 'leg curl').found)).toEqual([
			'Leg Curl',
			'Leg Curl Machine',
			'leg Curls',
			'Lying Leg Curl',
			'Seated Leg Curl',
			'Banded Leg Kurl',
			'Leg Kurl'
		]);
	});

	it('a name starts with the query when its first words are the typed words, the last as a prefix', () => {
		const library = ['Leg Curl', 'Legs Curl', 'Leg Extension Curl', 'Curl Leg'].map((name) =>
			exercise(name)
		);

		expect(names(searchExercises(library, 'leg cu').found)).toEqual([
			'Leg Curl',
			'Curl Leg',
			'Leg Extension Curl',
			'Legs Curl'
		]);
	});
});

describe('searching Exercises on the store', () => {
	it('puts Archived matches apart and last, in the same order', async () => {
		const store = await openStore({
			indexedDB: new IDBFactory(),
			IDBKeyRange,
			// No starter Exercises: these tests set up their own.
			recordTypes: [{ ...EXERCISE, starting: [] }],
			fetch: () => Promise.reject(new Error('offline'))
		});
		const exercises = exerciseLibrary(store);
		const ids = new Map<string, string>();
		for (const name of [
			'Dumbbell Bench Press',
			'Incline Dumbbell Bench Press',
			'Dumbbell Bemch Press',
			'Dumbbell Curl',
			'Dumbbell Fly',
			'Decline Dumbbell Bench Press',
			'Barbell Bench Press'
		]) {
			const added = await exercises.add({
				name,
				primaryMuscle: 'chest',
				secondaryMuscles: [],
				timed: false
			});
			if (added.ok) ids.set(name, added.id);
		}
		for (const name of ['Dumbbell Fly', 'Dumbbell Bench Press', 'Decline Dumbbell Bench Press']) {
			await store.write(EXERCISE.name, ids.get(name) ?? '', { archived: true });
		}

		const result = searchExercises(await exercises.list(), 'db bench');

		expect(names(result.found)).toEqual(['Incline Dumbbell Bench Press', 'Dumbbell Bemch Press']);
		expect(names(result.archived)).toEqual([
			'Dumbbell Bench Press',
			'Decline Dumbbell Bench Press'
		]);
	});
});

describe('closeMatches, for "Already have it?"', () => {
	const library = [
		exercise('Cable Lateral Raise', true),
		exercise('Dumbbell Lateral Raise'),
		exercise('Lateral Raise Machine'),
		exercise('Single-Arm Cable Lateral Raise'),
		exercise('Leaning Cable Lateral Raise'),
		exercise('Cable Lateral Raize'),
		exercise('Lu Raise'),
		exercise('Cable Fly')
	];

	it('uses the same matching and order as search, with Archived matches last', () => {
		expect(names(closeMatches(library, 'cable latreal raise'))).toEqual([
			'Cable Lateral Raize',
			'Leaning Cable Lateral Raise',
			'Single-Arm Cable Lateral Raise',
			'Cable Lateral Raise'
		]);
		expect(names(closeMatches(library, 'sa cable'))).toEqual(['Single-Arm Cable Lateral Raise']);
		expect(closeMatches(library, ' ')).toEqual([]);
	});

	it('tags an archived match Archived, and the others with their primary Muscle', () => {
		const list = [
			exercise('Cable Lateral Raise', true),
			{ ...exercise('Dumbbell Lateral Raise'), primaryMuscle: 'side-delts' as const },
			{ ...exercise('Lateral Raise Machine'), primaryMuscle: undefined }
		];

		expect(
			closeMatches(list, 'lateral').map((match) => [match.name, closeMatchTag(match)])
		).toEqual([
			['Lateral Raise Machine', ''],
			['Dumbbell Lateral Raise', 'Side delts'],
			['Cable Lateral Raise', 'Archived']
		]);
	});

	it('shows at most five, Archived ones only if there is room', () => {
		expect(names(closeMatches(library, 'raise'))).toEqual([
			'Dumbbell Lateral Raise',
			'Lateral Raise Machine',
			'Leaning Cable Lateral Raise',
			'Lu Raise',
			'Single-Arm Cable Lateral Raise'
		]);
		expect(names(closeMatches(library.slice(0, 3), 'raise'))).toEqual([
			'Dumbbell Lateral Raise',
			'Lateral Raise Machine',
			'Cable Lateral Raise'
		]);
	});
});

describe('oneEditApart', () => {
	it.each([
		['bench', 'bench', true],
		['', '', true],
		['bench', 'bemch', true],
		['bench', 'bnech', true],
		['bench', 'benc', true],
		['benc', 'bench', true],
		['bench', 'bench!', true],
		['bench', 'benches', false],
		['benches', 'bench', false],
		['abcd', 'xacd', false],
		['abcd', 'bxcd', false],
		['ab', 'ba', true],
		['bench', 'xbench', true],
		['xbench', 'bench', true],
		['bench', 'hcneb', false],
		['bench', 'bnecx', false],
		['bench', 'bxnch', true],
		['bench', 'bexxh', false]
	])('%j and %j: %j', (a, b, expected) => {
		expect(oneEditApart(a, b)).toBe(expected);
	});
});

describe('searchInList, for the search field on a list page', () => {
	const library = [
		exercise('Barbell Curl'),
		exercise('Cable Curl'),
		exercise('Leg Curl'),
		exercise('Drag Curl', true),
		exercise('Bench Press')
	];
	const arms = (e: Exercise) => !e.archived && e.name !== 'Leg Curl';

	it('lists the matches on the page first, then the other matches, then Archived ones', () => {
		const result = searchInList(library, 'curl', arms);

		expect(names(result.here)).toEqual(['Barbell Curl', 'Cable Curl']);
		expect(names(result.elsewhere)).toEqual(['Leg Curl']);
		expect(names(result.archived)).toEqual(['Drag Curl']);
	});

	it('keeps the best-first order of search in each part', () => {
		const result = searchInList(library, 'cable curl', arms);

		expect(names(result.here)).toEqual(['Cable Curl']);
		expect(result.elsewhere).toEqual([]);
	});

	it('on the Archived page, lists Archived matches first and the others after', () => {
		const result = searchInList(library, 'curl', (e) => e.archived);

		expect(names(result.here)).toEqual(['Drag Curl']);
		expect(names(result.elsewhere)).toEqual(['Barbell Curl', 'Cable Curl', 'Leg Curl']);
		expect(result.archived).toEqual([]);
	});

	it('with every Exercise on the page, has nothing elsewhere', () => {
		const result = searchInList(library, 'curl', (e) => !e.archived);

		expect(names(result.here)).toEqual(['Barbell Curl', 'Cable Curl', 'Leg Curl']);
		expect(result.elsewhere).toEqual([]);
		expect(names(result.archived)).toEqual(['Drag Curl']);
	});

	it('finds nothing for an empty query', () => {
		expect(searchInList(library, '  ', arms)).toEqual({ here: [], elsewhere: [], archived: [] });
	});
});
