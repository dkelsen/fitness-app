import type { CommandResult } from '#lib/programs/programs.js';
import type { RecordWrite } from '#lib/sync/store.js';
import { derivedId } from '#lib/sync/uuid.js';
import { stored } from './cycle-days.js';
import { noteFields, noteOn } from './day-notes.js';
import { PLANNED_EXERCISE, readPlannedIn, type LoggingPlace } from './records.js';
import { readRefusal } from './running.js';
import { CANT_LOG, readDayToLog, refused } from './sessions.js';
import { NOT_PLANNED } from './slots.js';
import { laterThan } from './state.js';
import type { TrainingStore } from './training.js';

export function saveSessionNote(
	store: TrainingStore,
	now: () => number,
	place: LoggingPlace,
	exerciseId: string,
	typed: string
): Promise<CommandResult> {
	return stored(async () => {
		const [found, planned] = await store.snapshot(async (read) => {
			const day = await readDayToLog(read, place);
			const session = day?.page.inProgress ? day.running.session : undefined;
			return [day, session && (await readPlannedIn(read, new Set([session.id])))] as const;
		});
		if (!found)
			return refused(await store.snapshot((read) => readRefusal(read, place.cycleId, CANT_LOG)));
		const { rows, slots, notes, keptIn } = found;
		const held = [...rows, ...(planned ?? slots)].find((row) => row.exerciseId === exerciseId);
		if (!held) return refused(NOT_PLANNED);
		const note = typed.trim();
		if (note === noteOn(notes, exerciseId)) return { ok: true };

		const before = notes.get(exerciseId);
		const notedAt = laterThan(before ? [before.notedAt] : [], now());
		const written = noteFields({ note, notedAt });
		const write: Pick<RecordWrite, 'id' | 'fields'> = planned
			? { id: held.id, fields: written }
			: {
					id: await derivedId(keptIn, held.id, exerciseId),
					fields: { parentId: keptIn, prescriptionId: held.id, exerciseId, ...written }
				};
		await store.writeMany([{ recordType: PLANNED_EXERCISE.name, ...write }]);
		return { ok: true };
	});
}
