/* eslint-disable no-restricted-imports -- PROTOTYPE: it writes seed records to the Device store */
import { deviceStore, devicePrograms } from '#lib/device-store.js';
import { EXERCISE, type Exercise } from '#lib/exercises/exercises.js';
import {
	linkedToNext,
	PRESCRIPTION,
	PROGRAM,
	WORKOUT_DAY,
	type ProgramLibrary
} from '#lib/programs/programs.js';
import { keyBetween } from '#lib/sync/sort-key.js';
import type { RecordWrite } from '#lib/sync/store.js';
import { isStarter, exercises as seedExercises, programs as seedPrograms } from './data.js';
import type { Program, Rx } from './data.js';

const SEEDED = 'prototype.programs-seeded';

function seedWrites(): RecordWrite[] {
	const writes: RecordWrite[] = [];
	const put = (recordType: string, id: string, fields: Record<string, unknown>) =>
		writes.push({ recordType, id, fields: { ...fields, deleted: false } });
	for (const { id, ...fields } of seedExercises())
		if (!isStarter(id)) put(EXERCISE.name, id, fields);
	let programKey: string | undefined;
	for (const program of seedPrograms()) {
		programKey = keyBetween(programKey, undefined);
		const { name, perWeek } = program;
		put(PROGRAM.name, program.id, { name, perWeek, sortKey: programKey, archived: false });
		let dayKey: string | undefined;
		for (const day of program.days) {
			dayKey = keyBetween(dayKey, undefined);
			put(WORKOUT_DAY.name, day.id, { programId: program.id, name: day.name, sortKey: dayKey });
			let rxKey: string | undefined;
			let superset = '';
			for (const { id, supersetWithNext, ...rx } of day.rx) {
				rxKey = keyBetween(rxKey, undefined);
				if (supersetWithNext) superset ||= `superset-${id}`;
				put(PRESCRIPTION.name, id, {
					...rx,
					workoutDayId: day.id,
					sortKey: rxKey,
					supersetId: superset
				});
				if (!supersetWithNext) superset = '';
			}
		}
	}
	return writes;
}

export async function putSeeds(reset: boolean): Promise<void> {
	if (!reset && localStorage.getItem(SEEDED)) return;
	const store = await deviceStore();
	const writes = seedWrites();
	await store.writeMany(writes);
	const seeded = new Set(writes.map((write) => write.id));
	const days = new Set<unknown>(seedPrograms().flatMap((program) => program.days.map((d) => d.id)));
	for (const rx of await store.read(PRESCRIPTION.name))
		if (days.has(rx.workoutDayId) && !seeded.has(rx.id))
			await store.remove(PRESCRIPTION.name, rx.id);
	const programs = new Set<unknown>(seedPrograms().map((program) => program.id));
	for (const day of await store.read(WORKOUT_DAY.name))
		if (programs.has(day.programId) && !seeded.has(day.id))
			await store.remove(WORKOUT_DAY.name, day.id);
	localStorage.setItem(SEEDED, '1');
}

async function programOn(library: ProgramLibrary): Promise<Program[]> {
	return Promise.all(
		(await library.list()).map(async ({ id, name, perWeek, archived }) => ({
			id,
			name,
			perWeek,
			archived,
			days: await Promise.all(
				(await library.workoutDays(id)).map(async (day) => {
					const held = await library.prescriptions(day.id);
					const rx: Rx[] = held.map((row, at) => ({
						id: row.id,
						exerciseId: row.exerciseId,
						sets: row.sets,
						from: row.from,
						to: row.to,
						note: row.note,
						supersetWithNext: linkedToNext(held, at)
					}));
					return { id: day.id, name: day.name, rx };
				})
			)
		}))
	);
}

export async function readDevice(): Promise<{ programs: Program[]; exercises: Exercise[] }> {
	const store = await deviceStore();
	const [programs, records] = await Promise.all([
		programOn(await devicePrograms()),
		store.read(EXERCISE.name)
	]);
	return { programs, exercises: records as unknown as Exercise[] };
}

export async function watchDevice(changed: () => void): Promise<void> {
	const store = await deviceStore();
	for (const { name } of [EXERCISE, PROGRAM, WORKOUT_DAY, PRESCRIPTION])
		store.live(name).subscribe((records) => records && changed());
}

export async function writeRx(id: string, rx: Omit<Rx, 'id' | 'supersetWithNext'>): Promise<void> {
	const { exerciseId, sets, from, to, note } = rx;
	const store = await deviceStore();
	await store.write(PRESCRIPTION.name, id, { exerciseId, sets, from, to, note });
}
