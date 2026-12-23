import { PRESCRIPTION, type Prescription } from '#lib/programs/programs.js';
import { catalogueId } from './exercise-catalogue.js';
import { keepChangeLog, prescriptionNamed } from './program-world.js';
import { dayOf, givenHolding, on, shownIn, type PrescriptionWorld } from './prescription-world.js';

export type Rows = (string | string[])[];

export async function givenRows(world: PrescriptionWorld, day: string, rows: Rows) {
	await givenHolding(world, day, rows.flat());
	for (const row of rows) {
		if (typeof row === 'string') continue;
		await givenSupersetId(world, row, crypto.randomUUID());
	}
}

export async function givenSupersetId(world: PrescriptionWorld, names: string[], id: string) {
	for (const name of names) {
		const { id: prescription } = await prescriptionNamed(world, name);
		await world.store.write(PRESCRIPTION.name, prescription, { supersetId: id });
	}
}

export async function labelsIn(world: PrescriptionWorld, day: string): Promise<string[]> {
	return (await shownIn(world, day)).map((prescription) => prescription.label);
}

export const labelled = (held: readonly Prescription[]) =>
	held.map((prescription) => `${prescription.label} ${prescription.exercise}`);

export async function rowsShownIn(world: PrescriptionWorld, day: string): Promise<string[]> {
	return labelled(await shownIn(world, day));
}

export async function join(world: PrescriptionWorld, above: string, below: string) {
	const [upper, lower] = await Promise.all([
		prescriptionNamed(world, above),
		prescriptionNamed(world, below)
	]);
	await keepChangeLog(world);
	world.action = 'join';
	world.result = await world.programs.joinSuperset(upper.id, lower.id);
}

export async function split(world: PrescriptionWorld, above: string, below: string) {
	const [upper, lower] = await Promise.all([
		prescriptionNamed(world, above),
		prescriptionNamed(world, below)
	]);
	await keepChangeLog(world);
	world.action = 'split';
	world.result = await world.programs.splitSuperset(upper.id, lower.id);
}

function soleDay(world: PrescriptionWorld): string {
	const [day, ...more] = world.days?.keys() ?? [];
	if (!day || more.length) throw new Error('the Scenario needs exactly one Workout Day');
	return day;
}

export async function shownOn(world: PrescriptionWorld, device: string, day = soleDay(world)) {
	return on(world, device).programs.prescriptions(dayOf(world, day).id);
}

export async function rowOn(world: PrescriptionWorld, device: string, name: string) {
	const found = (await shownOn(world, device)).find(
		(prescription) => prescription.exerciseId === catalogueId(name)
	);
	if (!found) throw new Error(`the ${device} shows no ${name}`);
	return found.id;
}

export async function joinOn(
	world: PrescriptionWorld,
	device: string,
	names: [string, string],
	time: string
) {
	const target = on(world, device);
	target.setTime(time);
	const [above, below] = await Promise.all(names.map((name) => rowOn(world, device, name)));
	const joined = await target.programs.joinSuperset(above, below);
	if (!joined.ok)
		throw new Error(`the ${device} could not join ${names.join(' and ')}: ${joined.problem}`);
}

type Place = (others: string[]) => Promise<number>;

export async function dropOn(
	world: PrescriptionWorld,
	device: string,
	name: string,
	place: Place,
	time: string
) {
	const target = on(world, device);
	target.setTime(time);
	const id = await rowOn(world, device, name);
	const drag = target.programs.dragPrescription(await shownOn(world, device), id);
	drag.moveTo(await place(drag.order.filter((other) => other !== id)));
	const dropped = await drag.drop();
	if (!dropped.ok) throw new Error(`the ${device} could not drop ${name}: ${dropped.problem}`);
}

export async function dropAt(world: PrescriptionWorld, name: string, place: Place) {
	const { id, workoutDayId } = await prescriptionNamed(world, name);
	const held = await world.programs.prescriptions(workoutDayId);
	await keepChangeLog(world);
	world.action = 'drag';
	const drag = world.programs.dragPrescription(held, id);
	drag.moveTo(await place(drag.order.filter((other) => other !== id)));
	world.result = await drag.drop();
}

export function between(others: string[], above: string, below: string): number {
	const at = others.indexOf(below);
	if (at < 1 || others[at - 1] !== above)
		throw new Error('the two rows are not next to each other');
	return at;
}

export const betweenRows =
	(world: PrescriptionWorld, above: string, below: string): Place =>
	async (others) =>
		between(
			others,
			(await prescriptionNamed(world, above)).id,
			(await prescriptionNamed(world, below)).id
		);

export const afterRow =
	(world: PrescriptionWorld, name: string): Place =>
	async (others) =>
		others.indexOf((await prescriptionNamed(world, name)).id) + 1;
