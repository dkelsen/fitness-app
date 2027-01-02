import type { Exercise } from './exercises.js';
import { muscleName } from './muscles.js';

type Searched = Pick<Exercise, 'name' | 'archived'>;

export interface SearchResult<T extends Searched = Exercise> {
	found: T[];
	archived: T[];
}

export const ABBREVIATIONS: Readonly<Record<string, string>> = {
	bb: 'barbell',
	db: 'dumbbell',
	kb: 'kettlebell',
	bw: 'bodyweight',
	ohp: 'overhead press',
	oh: 'overhead',
	bp: 'bench press',
	cgbp: 'close grip bench press',
	cg: 'close grip',
	wg: 'wide grip',
	dl: 'deadlift',
	rdl: 'romanian deadlift',
	sldl: 'stiff leg deadlift',
	sa: 'single arm',
	sl: 'single leg',
	bss: 'bulgarian split squat',
	ghr: 'glute ham raise',
	lp: 'leg press'
};

function wordsOf(text: string): string[] {
	return Array.from(text.toLowerCase().matchAll(/[\p{L}\p{N}]+/gu), (match) => match[0]);
}

function queryWords(query: string): string[] {
	return wordsOf(query).flatMap((word) =>
		Object.hasOwn(ABBREVIATIONS, word) ? wordsOf(ABBREVIATIONS[word]) : [word]
	);
}

const TYPO_MIN_LENGTH = 4;

export function oneEditApart(a: string, b: string): boolean {
	if (a === b) return true;
	let i = 0;
	while (a[i] === b[i]) i++;
	const changed = a.slice(i + 1) === b.slice(i + 1);
	const leftOut = a.slice(i) === b.slice(i + 1);
	const added = a.slice(i + 1) === b.slice(i);
	const swapped = a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
	return changed || leftOut || added || swapped;
}

const STARTS = 0;
const PREFIXES = 1;
const TYPOS = 2;

function tierOf(name: string, query: string[]): number | undefined {
	const words = wordsOf(name);
	const prefixed = (typed: string) => words.some((word) => word.startsWith(typed));
	const typo = (typed: string) =>
		typed.length >= TYPO_MIN_LENGTH && words.some((word) => oneEditApart(typed, word));
	if (query.every(prefixed)) {
		return words.join(' ').startsWith(query.join(' ')) ? STARTS : PREFIXES;
	}
	return query.every((typed) => prefixed(typed) || typo(typed)) ? TYPOS : undefined;
}

export function searchExercises<T extends Searched>(
	list: readonly T[],
	query: string
): SearchResult<T> {
	const typed = queryWords(query);
	if (!typed.length) return { found: [], archived: [] };
	const ranked = list
		.map((exercise) => ({ exercise, tier: tierOf(exercise.name, typed) }))
		.filter((hit): hit is { exercise: T; tier: number } => hit.tier !== undefined)
		.sort((a, b) => a.tier - b.tier || a.exercise.name.localeCompare(b.exercise.name, 'en'))
		.map((hit) => hit.exercise);
	return {
		found: ranked.filter((exercise) => !exercise.archived),
		archived: ranked.filter((exercise) => exercise.archived)
	};
}

export interface ListSearchResult {
	here: Exercise[];
	elsewhere: Exercise[];
	archived: Exercise[];
}

export function searchInList(
	list: readonly Exercise[],
	query: string,
	onPage: (exercise: Exercise) => boolean
): ListSearchResult {
	const { found, archived } = searchExercises(list, query);
	const ranked = [...found, ...archived];
	const others = ranked.filter((exercise) => !onPage(exercise));
	return {
		here: ranked.filter(onPage),
		elsewhere: others.filter((exercise) => !exercise.archived),
		archived: others.filter((exercise) => exercise.archived)
	};
}

export const CLOSE_MATCHES = 5;

export function closeMatches(list: readonly Exercise[], name: string): Exercise[] {
	const { found, archived } = searchExercises(list, name);
	return [...found, ...archived].slice(0, CLOSE_MATCHES);
}

export function closeMatchTag(exercise: Exercise): string {
	if (exercise.archived) return 'Archived';
	return exercise.primaryMuscle ? muscleName(exercise.primaryMuscle) : '';
}
