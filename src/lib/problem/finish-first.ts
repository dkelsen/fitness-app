export interface InProgress {
	cycleId: string;
	week: number;
	day: number;
	redoOf?: string;
	name: string;
}

export interface FinishFirst {
	ok: false;
	problem: string;
	inProgress: InProgress;
}

export type BlockedStep =
	'end the Cycle' | 'start a new Cycle' | `start ${string}` | `archive ${string}`;

export function finishFirst(inProgress: InProgress, step: BlockedStep): FinishFirst {
	const problem = `${inProgress.name} is still in progress. Finish it before you ${step}.`;
	return { ok: false, problem, inProgress };
}

export function isFinishFirst(result: object): result is FinishFirst {
	return 'inProgress' in result;
}
