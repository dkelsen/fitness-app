import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import guard from '../extensions/guard.ts';
import projectHooks from '../extensions/project-hooks.ts';
import { registerGuardForSubagents } from './subagent-guard.ts';
import type { PiContext, PiEvents, PiExtensionApi } from './pi-api.ts';

type Handlers = { [Name in keyof PiEvents]?: Parameters<PiExtensionApi['on']>[1][] };
type Registration = {
	sessionId: string;
	extensions: { id: string; path: string }[];
	requireForAllRunners: boolean;
};

let dir: string;
let notices: string[];
let ctx: PiContext;
let keyListeners: Set<(data: string) => unknown>;

function load(extension: (pi: PiExtensionApi) => void) {
	const handlers: Handlers = {};
	extension({
		on(name, handler) {
			(handlers[name] ??= []).push(handler as never);
		}
	});
	return async <Name extends keyof PiEvents>(name: Name, event: PiEvents[Name]['event']) => {
		const results: unknown[] = [];
		for (const handler of handlers[name] ?? []) results.push(await handler(event, ctx));
		return results.find((result) => result !== undefined);
	};
}

async function script(name: string, body: string) {
	await writeFile(join(dir, 'scripts', name), `#!/usr/bin/env bash\n${body}\n`, { mode: 0o755 });
}

beforeEach(async () => {
	dir = await mkdtemp(join(tmpdir(), 'fitally-pi-extension-'));
	await mkdir(join(dir, 'scripts'));
	await script('agent-stop-check.sh', 'exit 0');
	await script('design-review-check.sh', 'exit 0');
	await script('prune-worktrees.sh', 'touch pruned; echo "removed a: merged"');
	notices = [];
	keyListeners = new Set();
	ctx = {
		cwd: dir,
		mode: 'tui',
		hasUI: true,
		sessionManager: { getSessionId: () => 's1' },
		ui: {
			notify: (message) => notices.push(message),
			onTerminalInput(listener) {
				keyListeners.add(listener);
				return () => keyListeners.delete(listener);
			}
		}
	};
});

afterEach(async () => {
	vi.unstubAllEnvs();
	await rm(dir, { recursive: true, force: true });
});

describe('the guard extension', () => {
	it('blocks a merge in any tool that runs a command, and gives the reason', async () => {
		const emit = load(guard);

		expect(
			await emit('tool_call', { toolName: 'bash', input: { command: 'gh pr merge 1' } })
		).toMatchObject({ block: true, reason: expect.stringContaining('owner') as string });
		expect(
			await emit('tool_call', {
				toolName: 'subagent',
				input: { agent: 'reviewer', options: { gate: 'git push origin main' } }
			})
		).toMatchObject({ block: true });
	});

	it('lets other calls run', async () => {
		const emit = load(guard);

		expect(
			await emit('tool_call', { toolName: 'bash', input: { command: 'git status' } })
		).toBeUndefined();
	});
});

describe('the project hooks extension', () => {
	const settle = { outcome: 'completed', entries: [] } as const;

	it('sends the error text back and continues, after entries of other extensions', async () => {
		await script('agent-stop-check.sh', 'echo "Fix the tests." >&2; exit 2');
		const other = { type: 'custom', customType: 'other' };
		const emit = load(projectHooks);

		expect(await emit('agent_before_settle', { ...settle, entries: [other] })).toEqual({
			continue: true,
			entries: [
				other,
				{
					type: 'custom_message',
					customType: 'stop-check',
					content: 'Fix the tests.',
					display: true
				}
			]
		});
	});

	it('lets the agent settle when the checks pass', async () => {
		const emit = load(projectHooks);

		expect(await emit('agent_before_settle', settle)).toBeUndefined();
	});

	it.each(['aborted', 'error'] as const)(
		'runs no check after a run that ended as %s',
		async (outcome) => {
			await script('agent-stop-check.sh', 'echo "Fix the tests." >&2; exit 2');
			const emit = load(projectHooks);

			expect(await emit('agent_before_settle', { ...settle, outcome })).toBeUndefined();
		}
	);

	it.each([
		['a plain terminal', '\x1b'],
		['the Kitty protocol', '\x1b[27u'],
		['the Kitty protocol with Num Lock on', '\x1b[27;129:1u'],
		['modifyOtherKeys', '\x1b[27;1;27~']
	])('stops the checks when the user presses Esc in %s', async (_, escape) => {
		await script('agent-stop-check.sh', 'touch started; sleep 30 | cat');
		await script('design-review-check.sh', 'echo "Review." >&2; exit 2');
		const emit = load(projectHooks);

		const settling = emit('agent_before_settle', settle);
		await vi.waitFor(() => expect(existsSync(join(dir, 'started'))).toBe(true));
		const results = [...keyListeners].map((listener) => listener(escape));

		expect(results).toEqual([undefined]);
		expect(await settling).toBeUndefined();
		expect(notices.join()).toContain('Stopped by the user');
		expect(keyListeners.size).toBe(0);
	});

	it('goes on with the checks when the user presses other keys', async () => {
		await script('agent-stop-check.sh', 'touch started; sleep 0.3; echo "Fix." >&2; exit 2');
		const emit = load(projectHooks);

		const settling = emit('agent_before_settle', settle);
		await vi.waitFor(() => expect(existsSync(join(dir, 'started'))).toBe(true));
		for (const key of ['a', '\x1b[A', '\x1b[27;1:3u', '\x1b[27;5u']) {
			for (const listener of keyListeners) listener(key);
		}

		expect(await settling).toMatchObject({ continue: true });
	});

	it('writes to stderr that a check broke when there is no UI', async () => {
		await script('agent-stop-check.sh', 'echo "oops" >&2; exit 1');
		ctx = { ...ctx, mode: 'print', hasUI: false };
		const write = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
		const emit = load(projectHooks);

		await emit('agent_before_settle', settle);
		const written = write.mock.calls.map(([text]) => text).join('');
		write.mockRestore();

		expect(written).toMatch(/agent-stop-check\.sh did not finish.*oops\n$/);
	});

	it('starts the block count again after the agent settles', async () => {
		await script(
			'design-review-check.sh',
			'grep -q \'"stop_hook_active":false\' && exit 2; exit 0'
		);
		const emit = load(projectHooks);

		expect(await emit('agent_before_settle', settle)).toMatchObject({ continue: true });
		expect(await emit('agent_before_settle', settle)).toBeUndefined();
		await emit('agent_settled', {});
		expect(await emit('agent_before_settle', settle)).toMatchObject({ continue: true });
	});

	it('cleans up worktrees on startup only', async () => {
		const emit = load(projectHooks);

		await emit('session_start', { reason: 'new' }).catch(() => undefined);
		await emit('session_start', { reason: 'startup' }).catch(() => undefined);

		await vi.waitFor(() => expect(notices).toEqual(['removed a: merged']));
	});

	it('refuses to start subagents while the guard is not registered for them', async () => {
		const emit = load(projectHooks);

		for (const toolName of ['subagent', 'subagent_workflow', 'subagent_resume']) {
			expect(await emit('tool_call', { toolName, input: {} })).toMatchObject({ block: true });
		}
		expect(await emit('tool_call', { toolName: 'bash', input: {} })).toBeUndefined();
	});

	it('does nothing in a background subagent', async () => {
		vi.stubEnv('PI_SUBAGENT_CHILD', '1');
		await script('agent-stop-check.sh', 'echo "Fix the tests." >&2; exit 2');
		const emit = load(projectHooks);

		expect(await emit('agent_before_settle', settle)).toBeUndefined();
	});
});

describe('registering the guard for subagents', () => {
	const calls = () => (globalThis as { registrations?: Registration[] }).registrations;

	afterEach(() => {
		delete (globalThis as { registrations?: Registration[] }).registrations;
	});

	it('requires the guard file in every runner', async () => {
		const root = join(dir, 'npm/node_modules/pi-subagents');
		await mkdir(root, { recursive: true });
		await writeFile(
			join(root, 'package.json'),
			JSON.stringify({
				name: 'pi-subagents',
				type: 'module',
				exports: { './required-child-extensions': './api.js' }
			})
		);
		await writeFile(
			join(root, 'api.js'),
			'export const registerRequiredChildExtensions = (input) => { (globalThis.registrations ??= []).push(input); return { dispose() {} }; };'
		);

		await registerGuardForSubagents(dir, 's1');

		const path = resolve(import.meta.dirname, '../extensions/guard.ts');
		expect(calls()).toEqual([
			{ sessionId: 's1', extensions: [{ id: 'guard', path }], requireForAllRunners: true }
		]);
		expect(existsSync(path)).toBe(true);
	});

	it('fails when pi-subagents is not installed', async () => {
		await expect(registerGuardForSubagents(dir, 's1')).rejects.toThrow();
	});
});

describe('the agent files', () => {
	const agents = resolve(import.meta.dirname, '../agents');

	async function fields(name: string) {
		const text = await readFile(join(agents, name), 'utf8');
		const [, header] = text.split('---\n');
		return Object.fromEntries(
			header
				.trim()
				.split('\n')
				.map((line) => line.split(/:\s+/, 2))
		) as Record<string, string>;
	}

	it('never give a subagent the tool that starts subagents', async () => {
		for (const name of await readdir(agents)) {
			const { tools, allowNestedSubagents } = await fields(name);
			expect(tools.split(', ')).not.toContain('subagent');
			expect(allowNestedSubagents).toBeUndefined();
		}
	});

	it('give the reviewer and search no tool that edits files', async () => {
		for (const name of ['reviewer.md', 'search.md']) {
			const tools = (await fields(name)).tools.split(', ');
			expect(tools).not.toContain('edit');
			expect(tools).not.toContain('write');
		}
	});
});
