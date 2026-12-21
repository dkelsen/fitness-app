export interface Problem {
	headline: string;
	text: string;
}

let shown = $state<Problem | undefined>();

export function currentProblem(): Problem | undefined {
	return shown;
}

export function showProblem(problem: Problem): void {
	shown = problem;
}

export function closeProblem(): void {
	shown = undefined;
}
