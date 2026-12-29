import { offerUndo } from './offer-undo.js';
import type { ClearedSet, TrainingLog } from './training.js';

type Undoing = Pick<TrainingLog, 'canUndoClear' | 'undoClear'>;

export function offerUndoClear(log: Undoing, exercise: string, cleared: ClearedSet): void {
	offerUndo(
		{ text: `${exercise} Set ${cleared.number} cleared`, subject: exercise },
		{
			run: () => log.undoClear(cleared),
			spent: async () => {
				const allowed = await log.canUndoClear(cleared);
				return !allowed.ok && !!allowed.final;
			}
		}
	);
}
