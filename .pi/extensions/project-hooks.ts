import { join } from 'node:path';
import type { PiContext, PiExtensionApi } from '../lib/pi-api.ts';
import { createStopChecks, pruneWorktrees, recordSessionStart } from '../lib/project-scripts.ts';
import { registerGuardForSubagents, type Registration } from '../lib/subagent-guard.ts';

const PI_DIR = join(import.meta.dirname, '..');
const LAUNCH_TOOLS = new Set([
	'subagent',
	'subagent_workflow',
	'subagent_resume',
	'subagent_launch',
	'subagent_schedule'
]);
const ESC = '\u001b';
const ESC_KEY_REST = /^(?:\[27(?:;(?:1|65|129|193)(?::[12])?)?u|\[27;(?:1|65|129|193);27~)?$/;

function listenForEsc(ctx: PiContext) {
	const controller = new AbortController();
	const stopListening =
		ctx.mode === 'tui'
			? ctx.ui.onTerminalInput((data) => {
					if (data.startsWith(ESC) && ESC_KEY_REST.test(data.slice(1))) controller.abort();
					return undefined;
				})
			: () => undefined;
	return { signal: controller.signal, stopListening };
}

function warn(ctx: PiContext, notice: string) {
	if (ctx.hasUI) ctx.ui.notify(notice, 'warning');
	else process.stderr.write(`${notice}\n`);
}

export default function projectHooks(pi: PiExtensionApi) {
	if (process.env.PI_SUBAGENT_CHILD === '1') return;

	const stopChecks = createStopChecks();
	let registration: Registration | undefined;
	let notGuarded: string | undefined = 'the session has not started';

	pi.on('session_start', async (event, ctx) => {
		const projectDir = ctx.cwd;
		if (event.reason === 'startup') {
			pruneWorktrees(projectDir)
				.then((removed) => removed && ctx.ui.notify(removed, 'info'))
				.catch(() => undefined);
		}
		await recordSessionStart({
			projectDir,
			sessionId: ctx.sessionManager.getSessionId(),
			source: event.reason
		});
	});

	pi.on('session_start', async (_event, ctx) => {
		registration?.dispose();
		registration = undefined;
		try {
			registration = await registerGuardForSubagents(PI_DIR, ctx.sessionManager.getSessionId());
			notGuarded = undefined;
		} catch (error) {
			notGuarded = error instanceof Error ? error.message : String(error);
			throw error;
		}
	});

	pi.on('session_shutdown', () => registration?.dispose());

	pi.on('tool_call', (event) => {
		if (!notGuarded || !LAUNCH_TOOLS.has(event.toolName)) return;
		return {
			block: true,
			reason: `Blocked by .pi/extensions/project-hooks.ts: subagents would start without the guard (${notGuarded}). Report this and restart Pi after the fix.`
		};
	});

	pi.on('agent_before_settle', async (event, ctx) => {
		if (event.outcome !== 'completed') return;
		const esc = listenForEsc(ctx);
		const { feedback, notices } = await stopChecks
			.run({
				projectDir: ctx.cwd,
				sessionId: ctx.sessionManager.getSessionId(),
				signal: esc.signal
			})
			.finally(esc.stopListening);
		for (const notice of notices) warn(ctx, notice);
		if (!feedback || esc.signal.aborted) return;
		const message = {
			type: 'custom_message',
			customType: 'stop-check',
			content: feedback,
			display: true
		};
		return { entries: [...event.entries, message], continue: true };
	});

	pi.on('agent_settled', () => stopChecks.settled());
}
