import { execFile } from 'node:child_process';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { sandbox, type Sandbox } from './test-sandbox';

const script = resolve(import.meta.dirname, 'rerun-tests-kept.sh');
const run = promisify(execFile);

const head = '0123456789abcdef0123456789abcdef01234567';
let box: Sandbox;

const found = (id: number, status: string, display_title = 'Tests kept: PR 7') => ({
	id,
	status,
	run_number: id,
	display_title
});

async function answers(...lists: ReturnType<typeof found>[][]) {
	const lines = lists.map((workflow_runs) => JSON.stringify({ workflow_runs }));
	await box.respond('runs', lines.join('\n') + '\n');
}

async function rerun() {
	const env = {
		PATH: `${box.bin}:${process.env.PATH}`,
		GITHUB_REPOSITORY: 'the-owner/repo',
		HEAD_SHA: head,
		PR_NUMBER: '7',
		POLL_INTERVAL: '0',
		POLL_ATTEMPTS: '3'
	};
	try {
		const { stdout, stderr } = await run('bash', [script], { env });
		return { code: 0, output: stdout + stderr };
	} catch (error) {
		const { code, stdout, stderr } = error as { code: number; stdout: string; stderr: string };
		return { code, output: stdout + stderr };
	}
}

async function reruns() {
	return (await box.calls()).filter((call) => call.includes('/rerun'));
}

beforeEach(async () => {
	box = await sandbox('fitally-rerun-tests-kept-');
	await box.fake(
		'gh',
		`echo "$*" >>"${box.dir}/calls"
case "$*" in
*/rerun*)
	[[ -e "${box.responses}/refuse" ]] || exit 0
	rm "${box.responses}/refuse"
	echo "HTTP 403: already running" >&2
	exit 1
	;;
esac
list="${box.responses}/runs"
head -n 1 "$list"
if (($(wc -l <"$list") > 1)); then
	tail -n +2 "$list" >"$list.rest"
	mv "$list.rest" "$list"
fi`
	);
});

afterEach(async () => {
	await box.remove();
});

describe('rerun-tests-kept.sh', () => {
	it('runs the newest pull_request run of the commit again', async () => {
		await answers([found(11, 'completed'), found(12, 'completed'), found(10, 'completed')]);

		expect((await rerun()).code).toBe(0);
		expect(await reruns()).toEqual([
			'api --method POST repos/the-owner/repo/actions/runs/12/rerun'
		]);
		const list = (await box.calls())[0];
		expect(list).toContain('actions/workflows/tests-kept.yml/runs');
		expect(list).toContain('event=pull_request');
		expect(list).toContain(`head_sha=${head}`);
	});

	it('leaves the runs of other PRs with the same commit alone', async () => {
		await answers([
			found(12, 'completed'),
			found(13, 'completed', 'Tests kept: PR 77'),
			found(14, 'in_progress', 'Tests kept: PR 8')
		]);

		expect((await rerun()).code).toBe(0);
		expect(await reruns()).toEqual([
			'api --method POST repos/the-owner/repo/actions/runs/12/rerun'
		]);
	});

	it('fails with a clear message when no run belongs to the PR', async () => {
		await answers([found(13, 'completed', 'Tests kept: PR 8')]);

		const { code, output } = await rerun();

		expect(code).toBe(1);
		expect(output).toContain('No run of "Tests kept" for PR 7');
		expect(await reruns()).toEqual([]);
	});

	it('waits for a run that is still in progress', async () => {
		await answers([found(12, 'queued')], [found(12, 'in_progress')], [found(12, 'completed')]);

		expect((await rerun()).code).toBe(0);
		expect(await box.calls()).toHaveLength(4);
		expect(await reruns()).toHaveLength(1);
	});

	it('waits for a run that GitHub has not made yet', async () => {
		await answers([], [found(12, 'completed')]);

		expect((await rerun()).code).toBe(0);
		expect(await reruns()).toHaveLength(1);
	});

	it('tries again when GitHub refuses the re-run', async () => {
		await answers([found(12, 'completed')]);
		await box.respond('refuse', 'once');

		expect((await rerun()).code).toBe(0);
		expect(await reruns()).toHaveLength(2);
	});

	it('fails when no run finishes in time', async () => {
		await answers([found(12, 'in_progress')]);

		const { code, output } = await rerun();

		expect(code).toBe(1);
		expect(output).toContain('Re-run "Tests kept" by hand');
		expect(await reruns()).toEqual([]);
	});

	it('fails when GitHub cannot list the runs', async () => {
		await box.fake('gh', 'echo "HTTP 502" >&2\nexit 1');

		const { code, output } = await rerun();

		expect(code).toBe(1);
		expect(output).toContain('HTTP 502');
	});
});
