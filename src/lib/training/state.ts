import type { PlannedDay } from '#lib/programs/programs.js';
import type { Cycle } from './records.js';

export interface CycleDay {
	week: number;
	day: number;
	name: string;
	exercises: number;
	state: 'next' | 'open';
}

interface MaybeArchived {
	id: string;
	archived?: unknown;
}

function startedLast(cycles: readonly Cycle[]): Cycle | undefined {
	return [...cycles].sort((a, b) => a.startedAt - b.startedAt || (a.id < b.id ? -1 : 1)).at(-1);
}

export function runningCycle(
	cycles: readonly Cycle[],
	programs: readonly MaybeArchived[]
): Cycle | undefined {
	const last = startedLast(cycles);
	const program = programs.find(({ id }) => id === last?.programId);
	return program && program.archived !== true ? last : undefined;
}

export function cycleWeeks(cycle: Cycle, rotation: readonly PlannedDay[]): CycleDay[][] {
	return Array.from({ length: cycle.weeks }, (_, week) =>
		Array.from({ length: cycle.perWeek }, (_, day) => {
			const place = week * cycle.perWeek + day;
			const held = rotation[place % rotation.length];
			return {
				week: week + 1,
				day: day + 1,
				name: held?.name ?? '',
				exercises: held?.exercises ?? 0,
				state: place === 0 ? 'next' : 'open'
			};
		})
	);
}
