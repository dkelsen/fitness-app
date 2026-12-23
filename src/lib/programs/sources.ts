export interface ProgramAnswers {
	hasLoggedData: (id: string) => boolean;
	isCycleRunning: (id: string) => boolean;
}

export const programSources: ProgramAnswers = {
	hasLoggedData: () => false,
	isCycleRunning: () => false
};
