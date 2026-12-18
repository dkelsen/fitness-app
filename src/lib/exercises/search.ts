// Search for the Exercise module (#51), written by hand with no library.
import type { Exercise } from './exercises.js';
import { muscleName } from './muscles.js';

/** What a search finds: shown matches best first, then Archived matches. */
export interface SearchResult {
	found: Exercise[];
	archived: Exercise[];
}

/**
 * Abbreviations the Owner may type, each expanded into its words before matching. A typed
 * word that is exactly a key is replaced; a longer word ("sled") is left as typed.
 */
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

/** The lower-case words of `text`. Anything but a letter or a digit splits words. */
function wordsOf(text: string): string[] {
	return Array.from(text.toLowerCase().matchAll(/[\p{L}\p{N}]+/gu), (match) => match[0]);
}

/** The words of `query`, with each abbreviation expanded. */
function queryWords(query: string): string[] {
	return wordsOf(query).flatMap((word) =>
		Object.hasOwn(ABBREVIATIONS, word) ? wordsOf(ABBREVIATIONS[word]) : [word]
	);
}

/** A typed word this long or longer may have one typo. */
const TYPO_MIN_LENGTH = 4;

/**
 * Whether `a` and `b` are at most one edit apart: one letter changed, added or left out, or
 * two letters next to each other swapped.
 */
export function oneEditApart(a: string, b: string): boolean {
	if (a === b) return true;
	// The first place they differ. Each check below can only hold for the right lengths.
	let i = 0;
	while (a[i] === b[i]) i++;
	const changed = a.slice(i + 1) === b.slice(i + 1);
	const leftOut = a.slice(i) === b.slice(i + 1);
	const added = a.slice(i + 1) === b.slice(i);
	const swapped = a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
	return changed || leftOut || added || swapped;
}

/** How well a name matches: lower is better. */
const STARTS = 0;
const PREFIXES = 1;
const TYPOS = 2;

/** The tier `name` is in for the expanded `query`, or undefined when it doesn't match. */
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

/** The Exercises in `list` that match `query`, best first, Archived ones apart. */
export function searchExercises(list: readonly Exercise[], query: string): SearchResult {
	const typed = queryWords(query);
	if (!typed.length) return { found: [], archived: [] };
	const ranked = list
		.map((exercise) => ({ exercise, tier: tierOf(exercise.name, typed) }))
		.filter((hit): hit is { exercise: Exercise; tier: number } => hit.tier !== undefined)
		.sort((a, b) => a.tier - b.tier || a.exercise.name.localeCompare(b.exercise.name, 'en'))
		.map((hit) => hit.exercise);
	return {
		found: ranked.filter((exercise) => !exercise.archived),
		archived: ranked.filter((exercise) => exercise.archived)
	};
}

/** What the search field of a list page shows, each part best first. */
export interface ListSearchResult {
	/** The matches the page lists. */
	here: Exercise[];
	/** The other matches that are not Archived. */
	elsewhere: Exercise[];
	/** The other matches that are Archived. */
	archived: Exercise[];
}

/**
 * Searches every Exercise in `list` from a page that lists the ones `onPage` accepts. The
 * matches on the page come first; the others still show, so the Owner doesn't add an
 * Exercise that another page already has.
 */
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

/** How many close matches "Already have it?" shows. */
export const CLOSE_MATCHES = 5;

/**
 * The Exercises "Already have it?" shows while adding `name`: the same matching and order as
 * search, Archived ones last, at most `CLOSE_MATCHES`.
 */
export function closeMatches(list: readonly Exercise[], name: string): Exercise[] {
	const { found, archived } = searchExercises(list, name);
	return [...found, ...archived].slice(0, CLOSE_MATCHES);
}

/** What "Already have it?" shows under a close match's name: its Muscle, or Archived. */
export function closeMatchTag(exercise: Exercise): string {
	if (exercise.archived) return 'Archived';
	return exercise.primaryMuscle ? muscleName(exercise.primaryMuscle) : '';
}
