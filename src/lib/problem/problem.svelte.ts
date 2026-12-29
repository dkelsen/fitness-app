import { finishFirst, type BlockedStep, type InProgress } from './finish-first.js';

export interface Problem {
	headline: string;
	text: string;
	inProgress?: InProgress;
}

const FINISH_FIRST = 'Finish your Lifting Session first';

let shown = $state<Problem | undefined>();

export function currentProblem(): Problem | undefined {
	return shown;
}

export function showProblem(problem: Problem): void {
	shown = problem;
}

export function showRefused(
	headline: string,
	{ problem, inProgress }: { problem: string; inProgress?: InProgress }
): void {
	showProblem({ headline: inProgress ? FINISH_FIRST : headline, text: problem, inProgress });
}

export function askToFinishFirst(inProgress: InProgress, step: BlockedStep): void {
	showRefused(FINISH_FIRST, finishFirst(inProgress, step));
}

export function closeProblem(): void {
	shown = undefined;
}
