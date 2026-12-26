import { spawn } from 'node:child_process';
import { join } from 'node:path';

export const MAX_BLOCKS_IN_A_ROW = 8;

type ScriptOptions = {
	projectDir: string;
	timeoutMs: number;
	args?: string[];
	input?: object;
	signal?: AbortSignal;
};
type ScriptResult = { code: number | null; stdout: string; stderr: string };

export function runScript(name: string, options: ScriptOptions): Promise<ScriptResult> {
	const { projectDir, timeoutMs, args = [], input = {}, signal } = options;
	return new Promise((done) => {
		const child = spawn('bash', [join(projectDir, 'scripts', name), ...args], {
			cwd: projectDir,
			env: { ...process.env, AGENT_PROJECT_DIR: projectDir },
			detached: true
		});
		let stdout = '';
		let stderr = '';
		let ended = false;

		const finish = (code: number | null) => {
			clearTimeout(timer);
			signal?.removeEventListener('abort', abort);
			done({ code: ended ? null : code, stdout: stdout.trim(), stderr: stderr.trim() });
		};
		const end = (why: string) => {
			ended = true;
			stderr += `\n${why}`;
			try {
				if (child.pid) process.kill(-child.pid, 'SIGKILL');
			} catch {
				child.kill('SIGKILL');
			}
		};
		const abort = () => end('Stopped by the user.');
		const timer = setTimeout(() => end(`Over the time limit of ${timeoutMs} ms.`), timeoutMs);

		child.stdout.setEncoding('utf8').on('data', (chunk: string) => (stdout += chunk));
		child.stderr.setEncoding('utf8').on('data', (chunk: string) => (stderr += chunk));
		child.stdin.on('error', () => undefined);
		child.on('error', (error) => {
			stderr += error.message;
			finish(1);
		});
		child.on('close', finish);
		if (signal?.aborted) abort();
		else signal?.addEventListener('abort', abort);
		child.stdin.end(JSON.stringify(input));
	});
}

export function createStopChecks() {
	let blocksInARow = 0;

	return {
		async run(session: { projectDir: string; sessionId: string; signal?: AbortSignal }) {
			const { projectDir, sessionId, signal } = session;
			const input = {
				hook_event_name: 'Stop',
				session_id: sessionId,
				stop_hook_active: blocksInARow > 0
			};
			const scripts = [
				{ name: 'agent-stop-check.sh', timeoutMs: 300_000 },
				{ name: 'design-review-check.sh', timeoutMs: 10_000 }
			];
			const results = await Promise.all(
				scripts.map(async ({ name, timeoutMs }) => ({
					name,
					...(await runScript(name, { projectDir, timeoutMs, input, signal }))
				}))
			);

			const notices = results
				.filter(({ code }) => code !== 0 && code !== 2)
				.map(({ name, code, stderr }) => `${name} did not finish (exit code ${code}): ${stderr}`);
			const feedback = results
				.filter(({ code }) => code === 2)
				.map(({ name, stderr }) => stderr || `${name} failed.`)
				.join('\n\n');
			if (!feedback) return { notices };

			if (blocksInARow >= MAX_BLOCKS_IN_A_ROW) {
				notices.push(
					`The stop checks blocked ${MAX_BLOCKS_IN_A_ROW} times in a row, so the agent stops now. They still fail:\n${feedback}`
				);
				return { notices };
			}
			blocksInARow++;
			return { feedback, notices };
		},
		settled() {
			blocksInARow = 0;
		}
	};
}

export async function recordSessionStart(session: {
	projectDir: string;
	sessionId: string;
	source: string;
}) {
	await runScript('design-review-check.sh', {
		projectDir: session.projectDir,
		timeoutMs: 10_000,
		args: ['--session-start'],
		input: {
			hook_event_name: 'SessionStart',
			session_id: session.sessionId,
			source: session.source
		}
	});
}

export async function pruneWorktrees(projectDir: string): Promise<string> {
	const { stdout } = await runScript('prune-worktrees.sh', { projectDir, timeoutMs: 120_000 });
	return stdout
		.split('\n')
		.filter((line) => line.startsWith('removed'))
		.join('\n');
}
