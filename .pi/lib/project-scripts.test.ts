import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
	createStopChecks,
	MAX_BLOCKS_IN_A_ROW,
	pruneWorktrees,
	recordSessionStart,
	runScript
} from './project-scripts.ts';

let dir: string;

async function script(name: string, body: string) {
	await writeFile(join(dir, 'scripts', name), `#!/usr/bin/env bash\n${body}\n`, { mode: 0o755 });
}

async function received(name: string) {
	return JSON.parse(await readFile(join(dir, name), 'utf8')) as Record<string, unknown>;
}

beforeEach(async () => {
	dir = await mkdtemp(join(tmpdir(), 'fitally-pi-'));
	await mkdir(join(dir, 'scripts'));
	await script('agent-stop-check.sh', 'exit 0');
	await script('design-review-check.sh', 'exit 0');
});

afterEach(async () => {
	await rm(dir, { recursive: true, force: true });
});

describe('the stop checks', () => {
	const run = { sessionId: '019b-abc' };

	it('let the agent stop when both scripts pass', async () => {
		expect(await createStopChecks().run({ ...run, projectDir: dir })).toEqual({ notices: [] });
	});

	it('give the error text of each script that exits with 2 to the agent', async () => {
		await script('agent-stop-check.sh', 'echo "The unit tests fail." >&2; exit 2');
		await script('design-review-check.sh', 'echo "Run the design-review skill." >&2; exit 2');

		const { feedback } = await createStopChecks().run({ ...run, projectDir: dir });

		expect(feedback).toBe('The unit tests fail.\n\nRun the design-review skill.');
	});

	it('run in the project folder with AGENT_PROJECT_DIR set', async () => {
		await script('agent-stop-check.sh', 'echo "$AGENT_PROJECT_DIR|$(pwd -P)" >&2; exit 2');

		const { feedback } = await createStopChecks().run({ ...run, projectDir: dir });

		const [variable, folder] = feedback?.split('|') ?? [];
		expect(variable).toBe(dir);
		expect(folder).toMatch(/fitally-pi-/);
	});

	it('tell the scripts the session, and that a check already blocked, until the run settles', async () => {
		await script('design-review-check.sh', 'cat > input.json; echo "Review." >&2; exit 2');
		const checks = createStopChecks();

		await checks.run({ ...run, projectDir: dir });
		expect(await received('input.json')).toEqual({
			hook_event_name: 'Stop',
			session_id: '019b-abc',
			stop_hook_active: false
		});

		await checks.run({ ...run, projectDir: dir });
		expect(await received('input.json')).toMatchObject({ stop_hook_active: true });

		checks.settled();
		await checks.run({ ...run, projectDir: dir });
		expect(await received('input.json')).toMatchObject({ stop_hook_active: false });
	});

	it('stop blocking after a fixed number of blocks in a row, and say so', async () => {
		await script('agent-stop-check.sh', 'echo "Still red." >&2; exit 2');
		const checks = createStopChecks();
		for (let i = 0; i < MAX_BLOCKS_IN_A_ROW; i++) {
			expect((await checks.run({ ...run, projectDir: dir })).feedback).toBe('Still red.');
		}

		const { feedback, notices } = await checks.run({ ...run, projectDir: dir });

		expect(feedback).toBeUndefined();
		expect(notices.join()).toContain('Still red.');
	});

	it('report a script that breaks, and do not block', async () => {
		await script('agent-stop-check.sh', 'echo "oops" >&2; exit 1');
		await rm(join(dir, 'scripts/design-review-check.sh'));

		const { feedback, notices } = await createStopChecks().run({ ...run, projectDir: dir });

		expect(feedback).toBeUndefined();
		expect(notices).toHaveLength(2);
		expect(notices[0]).toContain('agent-stop-check.sh');
		expect(notices[0]).toContain('oops');
		expect(notices[1]).toContain('design-review-check.sh');
	});
});

describe('runScript', () => {
	it('ends a script and its child processes after the time limit', async () => {
		await script('slow.sh', 'sleep 30 | cat');

		const result = await runScript('slow.sh', { projectDir: dir, timeoutMs: 100 });

		expect(result.code).toBeNull();
		expect(result.stderr).toContain('time limit');
	});

	it('ends a script when the user aborts', async () => {
		await script('slow.sh', 'sleep 30 | cat');
		const abort = new AbortController();
		const running = runScript('slow.sh', {
			projectDir: dir,
			timeoutMs: 20_000,
			signal: abort.signal
		});
		abort.abort();

		expect((await running).code).toBeNull();
	});
});

describe('the session start', () => {
	it('is recorded for the design review with the session id', async () => {
		await script('design-review-check.sh', 'echo "$1" > mode; cat > input.json');

		await recordSessionStart({ projectDir: dir, sessionId: 's1', source: 'resume' });

		expect((await readFile(join(dir, 'mode'), 'utf8')).trim()).toBe('--session-start');
		expect(await received('input.json')).toEqual({
			hook_event_name: 'SessionStart',
			session_id: 's1',
			source: 'resume'
		});
	});

	it('reports only the worktrees that the clean-up removed', async () => {
		await script('prune-worktrees.sh', 'echo "kept a: open"; echo "removed b: merged"; echo x >&2');

		expect(await pruneWorktrees(dir)).toBe('removed b: merged');
	});
});
