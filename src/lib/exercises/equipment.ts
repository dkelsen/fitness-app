export const EQUIPMENT = [
	'Barbell',
	'Dumbbell',
	'Machine',
	'Smith machine',
	'Cable',
	'Bodyweight',
	'Band',
	'Other'
] as const;

export type Equipment = (typeof EQUIPMENT)[number];

export interface EquipmentGroup<T> {
	equipment: Equipment;
	items: T[];
}

export function byEquipment<T extends { name: string }>(items: readonly T[]): EquipmentGroup<T>[] {
	void items;
	return [];
}
