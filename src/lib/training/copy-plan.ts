import { keyBetween } from '#lib/sync/sort-key.js';
import type { RecordWrite } from '#lib/sync/store.js';
import { newId } from '#lib/sync/uuid.js';
import { noteFields, type DayNotes } from './day-notes.js';
import { PRESCRIPTION_COPY } from './records.js';
import type { CopiedRow } from './swapped-rows.js';

export function copyOfPlan(
	parentId: string,
	rows: readonly CopiedRow[],
	notes: DayNotes = new Map()
): RecordWrite[] {
	const sortKeys = new Map<string, string>();
	let last: string | undefined;
	return rows.map(({ id, exerciseId, sets, from, to, supersetId, swappedInAt }) => {
		const sortKey = sortKeys.get(id) ?? (last = keyBetween(last, undefined));
		sortKeys.set(id, sortKey);
		const swapped = swappedInAt === undefined ? {} : { swappedInAt };
		const written = notes.get(exerciseId);
		return {
			recordType: PRESCRIPTION_COPY.name,
			id: newId(),
			fields: {
				parentId,
				prescriptionId: id,
				exerciseId,
				sets,
				from,
				to,
				sortKey,
				supersetId,
				...swapped,
				...(written?.note ? noteFields(written) : {})
			}
		};
	});
}
