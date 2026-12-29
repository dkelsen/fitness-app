export type CommandResult = { ok: true } | { ok: false; problem: string };

export type Refused = Extract<CommandResult, { ok: false }>;

export type UndoResult = { ok: true } | (Refused & { final?: true });

export const SAVE_FAILED = 'This Device could not save it. Try again.';

export function refused(problem: string): Refused {
	return { ok: false, problem };
}

export async function orSaveFailed<T>(run: () => Promise<T>): Promise<T | Refused> {
	try {
		return await run();
	} catch {
		return refused(SAVE_FAILED);
	}
}

export function save(write: () => Promise<unknown>): Promise<CommandResult> {
	return orSaveFailed(async () => {
		await write();
		return { ok: true };
	});
}

export function finalUnlessUnsaved(undone: CommandResult): UndoResult {
	return undone.ok || undone.problem === SAVE_FAILED ? undone : { ...undone, final: true };
}
