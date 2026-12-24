import type { Exercise } from '#lib/exercises/exercises.js';
import { muscleName, musclesOf, type MuscleGroupName } from '#lib/exercises/muscles.js';

export interface PickerRow {
	id: string;
	name: string;
	support: string;
	there: boolean;
}

export interface PickerStep {
	group?: MuscleGroupName;
	query?: string;
	holds: ReadonlySet<string>;
	day: string;
}

const wordsOf = (query = '') => query.trim().toLowerCase().split(/\s+/).filter(Boolean);

function inGroup(exercise: Exercise, group: MuscleGroupName | undefined): boolean {
	if (!group) return true;
	return !!exercise.primaryMuscle && musclesOf(group).includes(exercise.primaryMuscle);
}

export function pickable(exercises: readonly Exercise[], group?: MuscleGroupName): Exercise[] {
	return exercises.filter((exercise) => !exercise.archived && inGroup(exercise, group));
}

export function pickerRows(exercises: readonly Exercise[], step: PickerStep): PickerRow[] {
	const words = wordsOf(step.query);
	return pickable(exercises, step.group)
		.filter((exercise) => words.every((word) => exercise.name.toLowerCase().includes(word)))
		.sort((a, b) => a.name.localeCompare(b.name))
		.map((exercise) => {
			const there = step.holds.has(exercise.id);
			const muscle = exercise.primaryMuscle ? muscleName(exercise.primaryMuscle) : '';
			return {
				id: exercise.id,
				name: exercise.name,
				support: there ? `${muscle} · In ${step.day}` : muscle,
				there
			};
		});
}

export const isSearching = (query: string) => wordsOf(query).length > 0;

export function noMatchLine(
	query: string,
	{ chip, hidden }: { chip: string | undefined; hidden: number }
): string {
	const what = chip && hidden > 0 ? `${chip} Exercise` : 'Exercise';
	return `No ${what} matches “${query.trim()}”`;
}
