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

const GUESSES: [RegExp, Equipment][] = [
	[/\bSmith\b/, 'Smith machine'],
	[/\bMachine\b/, 'Machine'],
	[/\b(?:Barbell|EZ-Bar|T-Bar|Trap Bar|Zercher|Landmine)\b/, 'Barbell'],
	[/\b(?:Dumbbell|Goblet)\b/, 'Dumbbell'],
	[/\b(?:Cable|Pulldown|Face Pull)\b/, 'Cable'],
	[/\bBand\b/, 'Band'],
	[
		/\b(?:Kettlebell|Plate|Stability Ball|Ring|Sled|Medicine Ball|Carry|Wrist Roller|Ab Wheel)\b/,
		'Other'
	],
	[
		/\b(?:Hack Squat|Leg Press|Pec Deck|Leg Extension|Leg Curl|Seated Calf Raise|Hip Abduction|Hip Adduction)\b/,
		'Machine'
	]
];

export function equipmentOf(name: string): Equipment {
	return GUESSES.find(([guess]) => guess.test(name))?.[1] ?? 'Bodyweight';
}

export function byEquipment<T extends { name: string }>(items: readonly T[]): EquipmentGroup<T>[] {
	return EQUIPMENT.map((equipment) => ({
		equipment,
		items: items.filter((item) => equipmentOf(item.name) === equipment)
	})).filter((group) => group.items.length > 0);
}
