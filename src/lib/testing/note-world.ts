import { catalogueId } from './exercise-catalogue.js';
import { loggingPage, loggingPlace } from './logging-world.js';
import type { SwapWorld } from './swap-world.js';

export async function writeNote(world: SwapWorld, exercise: string, note: string) {
	const place = await loggingPlace(world);
	return world.training.saveSessionNote(place, catalogueId(exercise), note);
}

export async function mustWriteNote(world: SwapWorld, exercise: string, note: string) {
	const saved = await writeNote(world, exercise, note);
	if (!saved.ok) throw new Error(`could not save the note on ${exercise}: ${saved.problem}`);
}

export async function notesOn(world: SwapWorld, exercise: string) {
	const found = (await loggingPage(world)).exercises.find((one) => one.exercise === exercise);
	if (!found) throw new Error(`the logging page does not show ${exercise}`);
	return { today: found.sessionNote, last: found.lastNote };
}
