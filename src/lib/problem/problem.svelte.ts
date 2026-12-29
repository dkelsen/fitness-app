import {
	finishFirst,
	isFinishFirst,
	type BlockedStep,
	type FinishFirst,
	type InProgress
} from './finish-first.js';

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

export function showFinishFirst({ problem, inProgress }: FinishFirst): void {
	showProblem({ headline: FINISH_FIRST, text: problem, inProgress });
}

export function showRefused(headline: string, refusal: { problem: string } | FinishFirst): void {
	if (isFinishFirst(refusal)) showFinishFirst(refusal);
	else showProblem({ headline, text: refusal.problem });
}

export function askToFinishFirst(inProgress: InProgress, step: BlockedStep): void {
	showFinishFirst(finishFirst(inProgress, step));
}

export function closeProblem(): void {
	shown = undefined;
}
