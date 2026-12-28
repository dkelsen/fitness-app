import type { ReadRecords, RecordType } from '#lib/sync/store.js';

export const CYCLE: RecordType = {
	name: 'cycle',
	fields: ['programId', 'weeks', 'perWeek', 'startedAt']
};

export interface Cycle {
	id: string;
	programId: string;
	weeks: number;
	perWeek: number;
	startedAt: number;
}

export async function readCycles(read: ReadRecords): Promise<Cycle[]> {
	return (await read(CYCLE.name)).map((record) => ({
		id: record.id,
		programId: String(record.programId),
		weeks: Number(record.weeks),
		perWeek: Number(record.perWeek),
		startedAt: Number(record.startedAt)
	}));
}
