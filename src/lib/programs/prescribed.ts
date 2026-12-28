import type { ReadRecords } from '#lib/sync/store.js';
import { PRESCRIPTION } from './programs.js';

export async function prescribedExerciseIds(read: ReadRecords): Promise<ReadonlySet<string>> {
	const prescriptions = await read(PRESCRIPTION.name);
	return new Set(prescriptions.map((prescription) => String(prescription.exerciseId)));
}
