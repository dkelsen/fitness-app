import { execFile } from 'node:child_process';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { sandbox, type Sandbox } from './test-sandbox';

const script = resolve(import.meta.dirname, 'owner-approved.sh');
const run = promisify(execFile);

const head = '0123456789abcdef0123456789abcdef01234567';
const older = 'fedcba9876543210fedcba9876543210fedcba98';
let box: Sandbox;

function review(state: string, minute: number, commit = head, login = 'the-owner') {
	const submitted_at = `2026-01-01T10:${String(minute).padStart(2, '0')}:00Z`;
	return { user: { login }, state, commit_id: commit, submitted_at };
}

async function approved(env: Record<string, string> = {}) {
	const base = {
		PATH: `${box.bin}:${process.env.PATH}`,
		GITHUB_REPOSITORY: 'the-owner/repo',
		GITHUB_REPOSITORY_OWNER: 'the-owner',
		PR_NUMBER: '7',
		HEAD_SHA: head
	};
	try {
		const { stdout, stderr } = await run('bash', [script], { env: { ...base, ...env } });
		return { code: 0, output: stdout + stderr };
	} catch (error) {
		const { code, stdout, stderr } = error as { code: number; stdout: string; stderr: string };
		return { code, output: stdout + stderr };
	}
}

beforeEach(async () => {
	box = await sandbox('fitally-owner-approved-');
	await box.fake('gh', `echo "$*" >>"${box.dir}/calls"\ncat "${box.responses}/reviews"`);
});

afterEach(async () => {
	await box.remove();
});

describe('owner-approved.sh', () => {
	it('accepts an approval of the newest commit by the owner', async () => {
		await box.respond('reviews', [review('APPROVED', 1)]);

		expect((await approved()).code).toBe(0);
		expect((await box.calls())[0]).toContain('repos/the-owner/repo/pulls/7/reviews');
	});

	it.each([
		['there is no review', []],
		['another person approved', [review('APPROVED', 1, head, 'someone')]],
		['the reviewer account is gone', [{ ...review('APPROVED', 1), user: null }]],
		['the owner approved an older commit', [review('APPROVED', 1, older)]],
		['the owner only commented', [review('COMMENTED', 1)]],
		['the approval was dismissed', [review('DISMISSED', 1)]],
		['the owner asked for changes later', [review('APPROVED', 1), review('CHANGES_REQUESTED', 2)]],
		['a later review was dismissed', [review('APPROVED', 1), review('DISMISSED', 2)]],
		['the list is not in time order', [review('CHANGES_REQUESTED', 2), review('APPROVED', 1)]]
	])('refuses when %s', async (_, reviews) => {
		await box.respond('reviews', reviews);

		expect((await approved()).code).toBe(1);
	});

	it.each([
		['a later comment by the owner', review('COMMENTED', 2)],
		['a later request for changes by another person', review('CHANGES_REQUESTED', 2, head, 'x')]
	])('keeps the approval after %s', async (_, later) => {
		await box.respond('reviews', [review('APPROVED', 1), later]);

		expect((await approved()).code).toBe(0);
	});

	it('accepts an approval after a request for changes', async () => {
		await box.respond('reviews', [review('CHANGES_REQUESTED', 1), review('APPROVED', 2)]);

		expect((await approved()).code).toBe(0);
	});

	it('reads every page of reviews', async () => {
		const pages = [[review('APPROVED', 1)], [review('CHANGES_REQUESTED', 2)]];
		await box.respond('reviews', pages.map((page) => JSON.stringify(page)).join('\n'));

		expect((await approved()).code).toBe(1);
		expect((await box.calls())[0]).toContain('--paginate');
	});

	it('gives its own exit code when GitHub fails, also after a page with an approval', async () => {
		await box.respond('reviews', [review('APPROVED', 1)]);
		await box.fake('gh', `cat "${box.responses}/reviews"\necho "HTTP 502" >&2\nexit 1`);

		const { code, output } = await approved();

		expect(code).toBe(2);
		expect(output).toContain('HTTP 502');
		expect(output).toContain('Cannot read the reviews of PR 7');
	});

	it.each(['', 'not json', '{"message":"Not Found"}'])(
		'gives its own exit code when the answer is "%s"',
		async (answer) => {
			await box.respond('reviews', answer);

			expect((await approved()).code).toBe(2);
		}
	);

	it.each(['PR_NUMBER', 'HEAD_SHA', 'GITHUB_REPOSITORY', 'GITHUB_REPOSITORY_OWNER'])(
		'gives its own exit code when %s is empty',
		async (name) => {
			await box.respond('reviews', [review('APPROVED', 1)]);

			const { code, output } = await approved({ [name]: '' });

			expect(code).toBe(2);
			expect(output).toContain(name);
		}
	);
});
