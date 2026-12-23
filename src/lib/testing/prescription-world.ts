import { pickerRows } from '#lib/programs/picker.js';
import {
	planOf,
	type Prescription,
	type PrescriptionDraft,
	type WorkoutDay
} from '#lib/programs/programs.js';
import type { MuscleGroupName } from '#lib/exercises/muscles.js';
import { catalogueId } from './exercise-catalogue.js';
import { alias, bothSync } from './exercise-world.js';
import {
	createOn,
	findWorkoutDay,
	givenWorkoutDays,
	keepChangeLog,
	prescriptionNamed,
	programDevice,
	type ProgramDevice,
	type ProgramWorld
} from './program-world.js';

export interface PrescriptionWorld extends ProgramWorld {
	days: Map<string, WorkoutDay>;
	picking: { day: WorkoutDay; exerciseIds: string[] };
	pickerNames: string[];
	shownBefore: Prescription[];
	addedIds: string[];
	edited: string;
}

export function dayOf(world: PrescriptionWorld, name: string): WorkoutDay {
	const day = world.days?.get(name);
	if (!day) throw new Error(`the Scenario has no Workout Day ${name}`);
	return day;
}

export async function givenDays(world: PrescriptionWorld, program: string, names: string[]) {
	const id = await givenWorkoutDays(world, program, names);
	world.days ??= new Map();
	for (const day of await world.programs.workoutDays(id)) world.days.set(day.name, day);
	return id;
}

export async function givenDay(world: PrescriptionWorld, name: string): Promise<WorkoutDay> {
	world.days ??= new Map();
	const found = world.days.has(name) ? undefined : await findWorkoutDay(world, name);
	if (found) world.days.set(name, found.day);
	if (!world.days.has(name)) await givenDays(world, `Program of ${name}`, [name]);
	return dayOf(world, name);
}

export async function givenHolding(world: PrescriptionWorld, name: string, exercises: string[]) {
	const day = await givenDay(world, name);
	const added = await world.programs.addPrescriptions(day, exercises.map(catalogueId));
	if (!added.ok) throw new Error(`could not add to ${name}: ${added.problem}`);
}

export async function addTo(world: PrescriptionWorld, exercises: string[], name: string) {
	const day = await givenDay(world, name);
	await keepChangeLog(world);
	world.action = 'add';
	world.result = await world.programs.addPrescriptions(day, exercises.map(catalogueId));
}

export async function savePickerWithNothing(world: PrescriptionWorld, name: string) {
	const day = await givenDay(world, name);
	await keepChangeLog(world);
	world.action = 'save';
	world.result = await world.programs.addPrescriptions(day, []);
}

export async function shownIn(world: PrescriptionWorld, name: string): Promise<Prescription[]> {
	return world.programs.prescriptions(dayOf(world, name).id);
}

export async function namesIn(world: PrescriptionWorld, name: string): Promise<string[]> {
	return (await shownIn(world, name)).map((prescription) => prescription.exercise);
}

export async function rowsIn(world: PrescriptionWorld, name: string) {
	return (await shownIn(world, name)).map((prescription) => ({
		label: prescription.label,
		Exercise: prescription.exercise,
		Prescription: planOf(prescription)
	}));
}

export async function archiveExercise(world: PrescriptionWorld, name: string) {
	await givenHolding(world, `Uses ${name}`, [name]);
	const archived = await world.exercises.archive(catalogueId(name));
	if (!archived.ok) throw new Error(`could not archive ${name}: ${archived.problem}`);
}

export async function openPicker(world: PrescriptionWorld, name: string, group: MuscleGroupName) {
	const day = await givenDay(world, name);
	const holds = new Set(
		(await world.programs.prescriptions(day.id)).map((shown) => shown.exerciseId)
	);
	const rows = pickerRows(await world.exercises.list(), { group, holds, day: day.name });
	world.pickerNames = rows.map((row) => row.name);
}

export async function dayOnBoth(world: PrescriptionWorld, name: string, exercises: string[]) {
	const phone = await programDevice(world, 'phone', '09:00:00');
	const laptop = await programDevice(world, 'laptop', '09:00:05');
	const programId = await createOn(world, phone, `Program of ${name}`);
	const [first] = await phone.programs.workoutDays(programId);
	const renamed = await phone.programs.renameWorkoutDay(first.id, name);
	if (!renamed.ok) throw new Error(`could not name the Workout Day ${name}: ${renamed.problem}`);
	const other = await phone.programs.addWorkoutDay(programId, `Not ${name}`);
	if (!other.ok) throw new Error(`could not add a second Workout Day: ${other.problem}`);
	const day = { ...first, name };
	world.days ??= new Map();
	world.days.set(name, day);
	const added = await phone.programs.addPrescriptions(day, exercises.map(catalogueId));
	if (!added.ok) throw new Error(`could not add to ${name}: ${added.problem}`);
	await phone.store.sync();
	await laptop.store.sync();
	return day;
}

export async function newExerciseOn(world: PrescriptionWorld, device: string, name: string) {
	const added = await on(world, device).exercises.add({
		name: alias(world, name),
		primaryMuscle: 'chest',
		secondaryMuscles: [],
		timed: false
	});
	if (!added.ok) throw new Error(`the ${device} could not add ${name}: ${added.problem}`);
	world.ids ??= new Map();
	world.ids.set(alias(world, name), added.id);
	return added.id;
}

export async function dayOnBothWithNew(world: PrescriptionWorld, name: string, exercise: string) {
	const day = await dayOnBoth(world, name, []);
	const id = await newExerciseOn(world, 'phone', exercise);
	const added = await on(world, 'phone').programs.addPrescriptions(day, [id]);
	if (!added.ok) throw new Error(`could not add ${exercise} to ${name}: ${added.problem}`);
	await bothSync(world);
	return day;
}

export function on(world: PrescriptionWorld, device: string): ProgramDevice {
	const found = world.devices?.[device];
	if (!found) throw new Error(`the Scenario has no ${device}`);
	return found;
}

export async function addOn(
	world: PrescriptionWorld,
	device: string,
	exercises: string[],
	name: string,
	time: string
) {
	const target = on(world, device);
	target.setTime(time);
	const day = dayOf(world, name);
	const idsIn = async () =>
		(await target.programs.prescriptions(day.id)).map((prescription) => prescription.id);
	const before = await idsIn();
	const added = await target.programs.addPrescriptions(day, exercises.map(catalogueId));
	if (!added.ok) throw new Error(`the ${device} could not add to ${name}: ${added.problem}`);
	world.addedIds ??= [];
	world.addedIds.push(...(await idsIn()).filter((id) => !before.includes(id)));
}

export async function deleteOn(
	world: PrescriptionWorld,
	device: string,
	name: string,
	time: string
) {
	const target = on(world, device);
	target.setTime(time);
	const day = dayOf(world, name);
	const removed = await target.programs.removeWorkoutDay(day.id);
	if (!removed.ok) throw new Error(`the ${device} could not delete ${name}: ${removed.problem}`);
	world.undo = () => target.programs.undoRemoveWorkoutDay(day);
}

export async function dayShownOn(world: PrescriptionWorld, device: string, name: string) {
	const { programs: library } = on(world, device);
	const day = dayOf(world, name);
	const programId = world.ids.get(alias(world, `Program of ${name}`));
	if (!programId) throw new Error(`no Program holds ${name}`);
	const days = await library.workoutDays(programId);
	if (!days.some((shown) => shown.id === day.id)) return undefined;
	return (await library.prescriptions(day.id)).map((prescription) => prescription.exercise);
}

export async function givenHoldingAs(
	world: PrescriptionWorld,
	day: string,
	name: string,
	draft: PrescriptionDraft
) {
	await givenHolding(world, day, [name]);
	const { id } = await prescriptionNamed(world, name);
	const saved = await world.programs.editPrescription(id, draft);
	if (!saved.ok) throw new Error(`could not save ${name} in ${day}: ${saved.problem}`);
}

export async function savePrescription(
	world: PrescriptionWorld,
	name: string,
	draft: Partial<PrescriptionDraft>
) {
	const prescription = await prescriptionNamed(world, name);
	await keepChangeLog(world);
	world.action = 'edit';
	world.edited = prescription.id;
	world.result = await world.programs.editPrescription(prescription.id, {
		sets: prescription.sets,
		from: prescription.from,
		to: prescription.to,
		note: prescription.note,
		...draft
	});
}

export async function editedRow(world: PrescriptionWorld): Promise<string> {
	for (const day of world.days.values()) {
		const held = await world.programs.prescriptions(day.id);
		const edited = held.find((prescription) => prescription.id === world.edited);
		if (edited) return planOf(edited);
	}
	throw new Error('no edited Prescription is shown');
}

export async function dayOnBothAs(
	world: PrescriptionWorld,
	name: string,
	exercise: string,
	draft: PrescriptionDraft
) {
	const day = await dayOnBoth(world, name, [exercise]);
	const phone = on(world, 'phone');
	const [held] = await phone.programs.prescriptions(day.id);
	const saved = await phone.programs.editPrescription(held.id, draft);
	if (!saved.ok) throw new Error(`the phone could not save ${exercise}: ${saved.problem}`);
	await bothSync(world);
}

export async function saveOn(
	world: PrescriptionWorld,
	device: string,
	exercise: string,
	name: string,
	draft: Pick<PrescriptionDraft, 'sets' | 'from' | 'to'>,
	time: string
) {
	const target = on(world, device);
	target.setTime(time);
	const held = await target.programs.prescriptions(dayOf(world, name).id);
	const prescription = held.find((shown) => shown.exercise === exercise);
	if (!prescription) throw new Error(`the ${device} shows no ${exercise} in ${name}`);
	const saved = await target.programs.editPrescription(prescription.id, {
		...draft,
		note: prescription.note
	});
	if (!saved.ok) throw new Error(`the ${device} could not save ${exercise}: ${saved.problem}`);
}

export async function plansShownOn(world: PrescriptionWorld, device: string, name: string) {
	const { programs: library } = on(world, device);
	if (!(await dayShownOn(world, device, name))) return undefined;
	const held = await library.prescriptions(dayOf(world, name).id);
	return held.map((prescription) => [prescription.exercise, planOf(prescription)]);
}

export { bothSync };
