import {
	finalUnlessUnsaved,
	orSaveFailed,
	refused,
	type CommandResult,
	type UndoResult
} from '#lib/commands.js';
import { PROGRAM } from '#lib/programs/programs.js';
import { newId } from '#lib/sync/uuid.js';
import { copyOfPlan } from './copy-plan.js';
import { readDayInCycle } from './cycle-days.js';
import { readCycles, SKIPPED_CYCLE_DAY, type CycleDayPlace } from './records.js';
import { NOT_RUNNING, readRefusal } from './running.js';
import { hasProgram, samePlace, startedLast } from './state.js';
import type { TrainingStore } from './training.js';

const CANT_SKIP = "This Cycle Day can't be skipped.";
const REPLACED = 'Another Cycle started after this one.';

export function skipCycleDay(store: TrainingStore, place: CycleDayPlace): Promise<CommandResult> {
	return orSaveFailed(async () => {
		const shown = await store.snapshot((read) => readDayInCycle(read, place));
		if (!shown?.page.canSkip) {
			const problem = await store.snapshot((read) => readRefusal(read, place.cycleId, CANT_SKIP));
			return refused(problem);
		}
		const id = newId();
		const { cycleId, week, day } = place;
		const { workoutDayId, name } = shown.page;
		await store.writeMany([
			{
				recordType: SKIPPED_CYCLE_DAY.name,
				id,
				fields: { cycleId, week, day, workoutDayId, name }
			},
			...copyOfPlan(id, shown.plan)
		]);
		return { ok: true };
	});
}

export async function undoSkip(store: TrainingStore, place: CycleDayPlace): Promise<UndoResult> {
	const undone = await orSaveFailed(async () => {
		const [skips, cycles, programs] = await store.snapshot((read) =>
			Promise.all([read(SKIPPED_CYCLE_DAY.name), readCycles(read), read(PROGRAM.name)])
		);
		const last = startedLast(cycles);
		if (last?.id !== place.cycleId) return refused(REPLACED);
		if (!hasProgram(last, programs)) return refused(NOT_RUNNING);
		await store.removeMany(
			skips
				.filter((skip) => samePlace(skip, place))
				.map(({ id }) => ({ recordType: SKIPPED_CYCLE_DAY.name, id }))
		);
		return { ok: true } as const;
	});
	return finalUnlessUnsaved(undone);
}
