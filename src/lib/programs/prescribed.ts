import type { ReadRecords } from '#lib/exercises/exercises.js';
import { PRESCRIPTION, PROGRAM, WORKOUT_DAY } from './programs.js';

export async function prescribedExerciseIds(read: ReadRecords): Promise<ReadonlySet<string>> {
	const [programs, days, prescriptions] = await Promise.all([
		read(PROGRAM.name),
		read(WORKOUT_DAY.name),
		read(PRESCRIPTION.name)
	]);
	const shownPrograms = new Set(programs.map((program) => program.id));
	const shownDays = new Set(
		days.filter((day) => shownPrograms.has(String(day.programId))).map((day) => day.id)
	);
	return new Set(
		prescriptions
			.filter((prescription) => shownDays.has(String(prescription.workoutDayId)))
			.map((prescription) => String(prescription.exerciseId))
	);
}
