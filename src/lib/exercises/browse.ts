import type { Exercise } from './exercises.js';
import { MUSCLE_GROUPS, musclesOf, type MuscleGroupName, type MuscleKey } from './muscles.js';
import { STARTER_EXERCISES } from './starters.js';

const starterIds = new Set(STARTER_EXERCISES.map((starter) => starter.id));

export function isStarterId(id: string): boolean {
	return starterIds.has(id);
}

const notArchived = (exercises: readonly Exercise[]) =>
	exercises.filter((exercise) => !exercise.archived);

export function exerciseCount(n: number): string {
	return `${n} Exercise${n === 1 ? '' : 's'}`;
}

export function allExercises(exercises: readonly Exercise[]): Exercise[] {
	return notArchived(exercises);
}

export function archivedExercises(exercises: readonly Exercise[]): Exercise[] {
	return exercises.filter((exercise) => exercise.archived);
}

export function addedByYou(exercises: readonly Exercise[]): Exercise[] {
	return notArchived(exercises).filter((exercise) => !isStarterId(exercise.id));
}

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
