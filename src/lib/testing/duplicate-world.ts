import { planOf, type ProgramLibrary } from '#lib/programs/programs.js';
import { catalogueId, catalogueNames } from './exercise-catalogue.js';
import { alias, bothSync } from './exercise-world.js';
import {
	createOn,
	givenProgram,
	givenWorkoutDays,
	idOfProgram,
	keepChangeLog,
	programDevice,
	programNamed,
	type ProgramWorld
} from './program-world.js';
import { on, type PrescriptionWorld } from './prescription-world.js';

export interface DuplicateWorld extends PrescriptionWorld {
	original: string;
	copy: string;
}

const PLANS = [
	{ sets: 3, from: 8, to: 12, note: 'Pause on the chest' },
	{ sets: 4, from: 6, to: 8, note: '' },
	{ sets: 2, from: 10, to: 15, note: 'Slow on the way down' }
];

export async function fillWorkoutDays(
	world: ProgramWorld,
	name: string,
	days: string[],
	each: number,
	supersetIn?: string
) {
	const programId = await idOfProgram(world, name);
	const [first] = await world.programs.workoutDays(programId);
	const renamed = await world.programs.renameWorkoutDay(first.id, days[0]);
	if (!renamed.ok) throw new Error(`could not rename Day 1 to ${days[0]}: ${renamed.problem}`);
	for (const day of days.slice(1)) {
		const added = await world.programs.addWorkoutDay(programId, day);
		if (!added.ok) throw new Error(`could not add ${day}: ${added.problem}`);
	}
	const names = catalogueNames(16);
	for (const [at, day] of (await world.programs.workoutDays(programId)).entries()) {
		const picked = Array.from({ length: each }, (_, step) => names[(at * 5 + step) % names.length]);
		const added = await world.programs.addPrescriptions(day, picked.map(catalogueId));
		if (!added.ok) throw new Error(`could not add to ${day.name}: ${added.problem}`);
		for (const [step, prescription] of (await world.programs.prescriptions(day.id)).entries()) {
			const saved = await world.programs.editPrescription(
				prescription.id,
				PLANS[(at + step) % PLANS.length]
			);
			if (!saved.ok) throw new Error(`could not plan ${prescription.exercise}: ${saved.problem}`);
		}
		if (day.name !== supersetIn) continue;
		const [upper, lower] = await world.programs.prescriptions(day.id);
		const joined = await world.programs.joinSuperset(upper.id, lower.id);
		if (!joined.ok) throw new Error(`could not join in ${day.name}: ${joined.problem}`);
	}
	return programId;
}

export async function givenPrescriptions(world: ProgramWorld, name: string, count: number) {
	await givenProgram(world, name);
	await fillWorkoutDays(world, name, ['Push', 'Pull', 'Legs'], count / 3);
}

export async function duplicate(world: DuplicateWorld, name: string) {
	const id = await idOfProgram(world, name);
	await keepChangeLog(world);
	world.original = name;
	world.action = 'duplicate';
	world.result = await world.programs.duplicate(id);
}

export async function givenCopy(world: DuplicateWorld, name: string, copy: string) {
	await givenWorkoutDays(world, name, ['Push', 'Pull', 'Legs']);
	await duplicate(world, name);
	if (!(world.result as { ok: boolean }).ok) throw new Error(`could not duplicate ${name}`);
	await programNamed(world, copy);
	world.copy = copy;
}

export async function contentOf(library: ProgramLibrary, programId: string) {
	const days = await library.workoutDays(programId);
	return Promise.all(
		days.map(async (day) => ({
			day: day.name,
			rows: (await library.prescriptions(day.id)).map((prescription) => ({
				label: prescription.label,
				exercise: prescription.exercise,
				plan: planOf(prescription)
			}))
		}))
	);
}

export async function shownContent(world: ProgramWorld, name: string) {
	return contentOf(world.programs, (await programNamed(world, name)).id);
}

export async function programOnBoth(
	world: PrescriptionWorld,
	name: string,
	day: string,
	exercise: string,
	plan: { sets: number; from: number; to: number }
) {
	const phone = await programDevice(world, 'phone', '09:00:00');
	await programDevice(world, 'laptop', '09:00:05');
	const programId = await createOn(world, phone, name);
	const [first] = await phone.programs.workoutDays(programId);
	const renamed = await phone.programs.renameWorkoutDay(first.id, day);
	if (!renamed.ok) throw new Error(`could not name the Workout Day ${day}: ${renamed.problem}`);
	const shown = { ...first, name: day };
	world.days ??= new Map();
	world.days.set(day, shown);
	const added = await phone.programs.addPrescriptions(shown, [catalogueId(exercise)]);
	if (!added.ok) throw new Error(`could not add ${exercise} to ${day}: ${added.problem}`);
	const [held] = await phone.programs.prescriptions(shown.id);
	const saved = await phone.programs.editPrescription(held.id, { ...plan, note: '' });
	if (!saved.ok) throw new Error(`could not plan ${exercise}: ${saved.problem}`);
	await bothSync(world);
}

export async function duplicateOn(
	world: PrescriptionWorld,
	device: string,
	name: string,
	time: string
) {
	const target = on(world, device);
	target.setTime(time);
	const id = world.ids.get(alias(world, name));
	if (!id) throw new Error(`no Device has the Program ${name}`);
	const copied = await target.programs.duplicate(id);
	if (!copied.ok) throw new Error(`the ${device} could not duplicate ${name}: ${copied.problem}`);
}

export async function plansShownOn(
	world: PrescriptionWorld,
	device: string,
	exercise: string,
	program: string
) {
	const { programs: library } = on(world, device);
	const shown = (await library.list()).find((listed) => listed.name === alias(world, program));
	if (!shown) throw new Error(`the ${device} shows no Program ${program}`);
	const content = await contentOf(library, shown.id);
	return content.flatMap(({ rows }) =>
		rows.filter((row) => row.exercise === exercise).map((row) => row.plan)
	);
}
