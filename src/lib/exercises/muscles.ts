export const MUSCLE_KEYS = [
	'chest',
	'upper-chest',
	'lats',
	'upper-back',
	'traps',
	'lower-back',
	'front-delts',
	'side-delts',
	'rear-delts',
	'biceps',
	'triceps',
	'forearms',
	'quads',
	'hamstrings',
	'glutes',
	'calves',
	'adductors',
	'abductors',
	'abs',
	'obliques'
] as const;

export type MuscleKey = (typeof MUSCLE_KEYS)[number];

export type MuscleGroupName = 'Chest' | 'Back' | 'Shoulders' | 'Arms' | 'Legs' | 'Core';

export interface MuscleGroup {
	name: MuscleGroupName;
	muscles: readonly MuscleKey[];
}

export const MUSCLE_GROUPS: readonly MuscleGroup[] = [
	{ name: 'Chest', muscles: ['chest', 'upper-chest'] },
	{ name: 'Back', muscles: ['lats', 'upper-back', 'traps', 'lower-back'] },
	{ name: 'Shoulders', muscles: ['front-delts', 'side-delts', 'rear-delts'] },
	{ name: 'Arms', muscles: ['biceps', 'triceps', 'forearms'] },
	{ name: 'Legs', muscles: ['quads', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors'] },
	{ name: 'Core', muscles: ['abs', 'obliques'] }
];

const NAMES: Record<MuscleKey, string> = {
	chest: 'Chest',
	'upper-chest': 'Upper chest',
	lats: 'Lats',
	'upper-back': 'Upper back',
	traps: 'Traps',
	'lower-back': 'Lower back',
	'front-delts': 'Front delts',
	'side-delts': 'Side delts',
	'rear-delts': 'Rear delts',
	biceps: 'Biceps',
	triceps: 'Triceps',
	forearms: 'Forearms',
	quads: 'Quads',
	hamstrings: 'Hamstrings',
	glutes: 'Glutes',
	calves: 'Calves',
	adductors: 'Adductors',
	abductors: 'Abductors',
	abs: 'Abs',
	obliques: 'Obliques'
};

const MUSCLES_OF = Object.fromEntries(
	MUSCLE_GROUPS.map((group) => [group.name, group.muscles])
) as Record<MuscleGroupName, readonly MuscleKey[]>;

export function musclesOf(group: MuscleGroupName): readonly MuscleKey[] {
	return MUSCLES_OF[group];
}

export const MUSCLES: readonly MuscleKey[] = MUSCLE_GROUPS.flatMap((group) => group.muscles);

export function isMuscle(value: unknown): value is MuscleKey {
	return (MUSCLE_KEYS as readonly unknown[]).includes(value);
}

export function muscleName(key: MuscleKey): string {
	return NAMES[key];
}

const GROUP_OF = Object.fromEntries(
	MUSCLE_GROUPS.flatMap((group) => group.muscles.map((key) => [key, group.name]))
) as Record<MuscleKey, MuscleGroupName>;

export function muscleGroupOf(key: MuscleKey): MuscleGroupName {
	return GROUP_OF[key];
}

export function muscleGroupSlug(group: MuscleGroupName): string {
	return group.toLowerCase();
}

export function muscleGroupOfSlug(slug: string): MuscleGroupName | undefined {
	return MUSCLE_GROUPS.find((group) => muscleGroupSlug(group.name) === slug)?.name;
}
