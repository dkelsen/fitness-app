// Browsing the Exercise library (#54, #57): the counts on the Exercises index, the Muscle Group
// pages and the All Exercises, Added by you and Archived lists. Each takes the shown
// Exercises, as `list` or `live` give them. All but Archived leave Archived ones out.
import type { Exercise } from './exercises.js';
import { MUSCLE_GROUPS, musclesOf, type MuscleGroupName, type MuscleKey } from './muscles.js';
import { STARTER_EXERCISES } from './starters.js';

const starterIds = new Set(STARTER_EXERCISES.map((starter) => starter.id));

/**
 * Whether `id` is the id of a starter Exercise. The one place that decides it: every
 * Exercise whose id is not a starter id is added by you.
 */
export function isStarterId(id: string): boolean {
	return starterIds.has(id);
}

const notArchived = (exercises: readonly Exercise[]) =>
	exercises.filter((exercise) => !exercise.archived);

/** A count of Exercises as pages write it: "1 Exercise", "2 Exercises". */
export function exerciseCount(n: number): string {
	return `${n} Exercise${n === 1 ? '' : 's'}`;
}

/** All Exercises: every Exercise that is not Archived, in the order given. */
export function allExercises(exercises: readonly Exercise[]): Exercise[] {
	return notArchived(exercises);
}

/** Archived: the Archived Exercises, in the order given. */
export function archivedExercises(exercises: readonly Exercise[]): Exercise[] {
	return exercises.filter((exercise) => exercise.archived);
}

/** Added by you: the Exercises that are not starter Exercises, in the order given. */
export function addedByYou(exercises: readonly Exercise[]): Exercise[] {
	return notArchived(exercises).filter((exercise) => !isStarterId(exercise.id));
}

/** How many Exercises each Muscle Group holds, by primary Muscle. */
export function countByMuscleGroup(
	exercises: readonly Exercise[]
): Record<MuscleGroupName, number> {
	const shown = notArchived(exercises);
	return Object.fromEntries(
		MUSCLE_GROUPS.map((group) => [
			group.name,
			shown.filter((exercise) => group.muscles.some((muscle) => muscle === exercise.primaryMuscle))
				.length
		])
	) as Record<MuscleGroupName, number>;
}

/**
 * A Muscle Group's Exercises under their primary Muscle, in the group's Muscle order and the
 * order given within a Muscle. Muscles with no Exercises are left out.
 */
export function byPrimaryMuscle(
	exercises: readonly Exercise[],
	group: MuscleGroupName
): [MuscleKey, Exercise[]][] {
	const shown = notArchived(exercises);
	return musclesOf(group)
		.map((muscle): [MuscleKey, Exercise[]] => [
			muscle,
			shown.filter((exercise) => exercise.primaryMuscle === muscle)
		])
		.filter(([, list]) => list.length > 0);
}
