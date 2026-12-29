import { MAX_REPS, MAX_SECONDS } from '#lib/programs/programs.js';
import type { LoggedSet } from './records.js';

export interface TypedSet {
	weight: string;
	count: string;
}

type SetValues = Pick<LoggedSet, 'weight' | 'count'>;

export interface SetProblems {
	weight?: string;
	count?: string;
}

type Checked<T> = { value: T; problem?: undefined } | { problem: string };

const MAX_WEIGHT = 999.99;
const NOT_A_NUMBER = 'Enter a number.';

function numberIn(typed: string): number | undefined {
	const text = typed.trim().replace(',', '.');
	return /^(\d+(\.\d*)?|\.\d+)$/.test(text) ? Number(text) : undefined;
}

function checkWeight(typed: string): Checked<number | null> {
	if (!typed.trim()) return { value: null };
	const weight = numberIn(typed);
	if (weight === undefined) return { problem: NOT_A_NUMBER };
	if (weight > MAX_WEIGHT) return { problem: `Use ${MAX_WEIGHT} or less.` };
	if (Number(weight.toFixed(2)) !== weight) return { problem: 'Use 2 decimals at most.' };
	return { value: weight || null };
}

function checkCount(typed: string, timed: boolean): Checked<number> {
	if (!typed.trim()) return { problem: timed ? 'Enter the seconds.' : 'Enter the reps.' };
	const count = numberIn(typed);
	const max = timed ? MAX_SECONDS : MAX_REPS;
	if (count === undefined) return { problem: NOT_A_NUMBER };
	if (count < 1) return { problem: 'Use 1 or more.' };
	if (count > max) return { problem: `Use ${max} or less.` };
	if (timed && !Number.isInteger(count)) return { problem: 'Use whole seconds.' };
	if (!Number.isInteger(count * 2)) return { problem: 'Use whole or half reps.' };
	return { value: count };
}

export function checkSet(
	typed: TypedSet,
	timed: boolean
): { ok: true; values: SetValues } | { ok: false; problem: string; problems: SetProblems } {
	const weight = checkWeight(typed.weight);
	const count = checkCount(typed.count, timed);
	if (weight.problem === undefined && count.problem === undefined)
		return { ok: true, values: { weight: weight.value, count: count.value } };
	const problems: SetProblems = {};
	if (weight.problem) problems.weight = weight.problem;
	if (count.problem) problems.count = count.problem;
	return { ok: false, problem: weight.problem ?? count.problem ?? '', problems };
}

export interface SetParts {
	weight: string;
	count: string;
}

export function setParts({ weight, count }: SetValues, timed: boolean): SetParts {
	return { weight: String(weight || 'BW'), count: `${count}${timed ? ' s' : ''}` };
}

export function setText(values: SetValues, timed: boolean): string {
	const { weight, count } = setParts(values, timed);
	return `${weight} × ${count}`;
}
