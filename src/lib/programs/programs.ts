import type { Readable } from 'svelte/store';
import type { RecordType, SafetyRule, Store } from '#lib/sync/store.js';

export const PROGRAM: RecordType = {
	name: 'program',
	fields: ['name', 'perWeek', 'sortKey', 'archived']
};

export const WORKOUT_DAY: RecordType = {
	name: 'workoutDay',
	fields: ['programId', 'name', 'sortKey']
};

export interface Program {
	id: string;
	name: string;
	perWeek: number;
	archived: boolean;
	workoutDays: number;
	cycleRunning: boolean;
	storedName?: string;
}

export interface WorkoutDay {
	id: string;
	name: string;
}

export interface ProgramDraft {
	name: string;
	perWeek: number | undefined;
}

export type ProgramAction = 'delete' | 'archive' | 'restore';

export type CreateResult = { ok: true; id: string } | { ok: false; problem: string };
export type CommandResult = { ok: true } | { ok: false; problem: string };

export type ProgramStore = Pick<Store, 'write' | 'writeMany' | 'remove' | 'read' | 'live'>;

export interface ProgramSources {
	hasLoggedData?: (id: string) => boolean;
	isCycleRunning?: (id: string) => boolean;
}

export const SAVE_FAILED = 'This Device could not save it. Try again.';

const notBuilt = (): never => {
	throw new Error('The Program library is not built yet');
};

export function programSafetyRule(hasLoggedData: (id: string) => boolean): SafetyRule {
	void hasLoggedData;
	return (records) => records;
}

export function factsLine(program: Program): string {
	void program;
	return notBuilt();
}

export function programLibrary(store: ProgramStore, sources: ProgramSources = {}) {
	void store;
	void sources;
	return {
		list: (): Promise<Program[]> => notBuilt(),
		live: (): Readable<Program[] | undefined> => notBuilt(),
		find: (id: string): Promise<Program | undefined> => notBuilt(),
		workoutDays: (programId: string): Promise<WorkoutDay[]> => notBuilt(),
		create: (draft: ProgramDraft): Promise<CreateResult> => notBuilt(),
		edit: (id: string, draft: ProgramDraft): Promise<CommandResult> => notBuilt(),
		actionFor: (program: Program): ProgramAction => notBuilt(),
		remove: (id: string): Promise<CommandResult> => notBuilt(),
		archive: (id: string): Promise<CommandResult> => notBuilt(),
		restore: (id: string): Promise<CommandResult> => notBuilt(),
		undoRestore: (id: string): Promise<CommandResult> => notBuilt()
	};
}

export type ProgramLibrary = ReturnType<typeof programLibrary>;
