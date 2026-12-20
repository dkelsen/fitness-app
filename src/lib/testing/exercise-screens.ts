import { deviceExercises } from '#lib/device-store.js';
import type { MuscleKey } from '#lib/exercises/muscles.js';

export interface AliasWorld {
	suffix?: string;
	aliased?: string[];
}

export const aliasOf = (world: AliasWorld, name: string) =>
	world.suffix && (!world.aliased || world.aliased.includes(name))
		? `${name} ${world.suffix}`
		: name;

export async function addToDevice(
	name: string,
	primaryMuscle: MuscleKey,
	secondaryMuscles: MuscleKey[] = []
): Promise<string> {
	const added = await (
		await deviceExercises()
	).add({ name, primaryMuscle, secondaryMuscles, timed: false });
	if (!added.ok) throw new Error(added.problem);
	return added.id;
}

export async function idOnDevice(name: string): Promise<string | undefined> {
	const all = await (await deviceExercises()).list();
	return all.find((exercise) => exercise.name === name)?.id;
}
