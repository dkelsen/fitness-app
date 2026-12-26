import { execFile } from 'node:child_process';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { sandbox, type Sandbox } from './test-sandbox';

const script = resolve(import.meta.dirname, 'check-staging-deploy.sh');
const run = promisify(execFile);

const sha = '0123456789abcdef0123456789abcdef01234567';
const sameShortSha = '0123456fffffffffffffffffffffffffffffffff';
const other = 'fedcba9876543210fedcba9876543210fedcba98';
let box: Sandbox;

async function health(...versions: string[]) {
	const lines = versions.map((v) => JSON.stringify({ status: 'ok', version: v }));
	await box.respond('health', lines.join('\n') + '\n');
}

async function openPrs(prs: { number: number; headRefOid: string }[]) {
	await box.respond('prs', prs);
}

async function check(env: Record<string, string> = {}) {
	const base = {
		PATH: `${box.bin}:${process.env.PATH}`,
		HOME: box.dir,
		STAGING_URL: 'https://staging.fit.example.com',
		GITHUB_REPOSITORY: 'owner/repo',
		SHA: sha,
		POLL_INTERVAL: '0',
		POLL_ATTEMPTS: '3'
	};
	let code = 0;
	let output: string;
	try {
		const result = await run('bash', [script], { env: { ...base, ...env } });
		output = result.stdout + result.stderr;
	} catch (error) {
		const e = error as { code: number; stdout: string; stderr: string };
		code = e.code;
		output = e.stdout + e.stderr;
	}
	const calls = await box.calls();
	return { code, output, calls, comments: calls.filter((c) => c.startsWith('gh pr comment')) };
}

beforeEach(async () => {
	box = await sandbox('fitally-check-staging-');
	await box.fake(
		'curl',
		`for url in "$@"; do :; done
echo "curl $url" >> "${box.dir}/calls"
[ "$url" = https://staging.fit.example.com/api/health ] || exit 6
line=$(head -n 1 "${box.responses}/health")
[ "$(wc -l < "${box.responses}/health")" -gt 1 ] && sed -i.bak 1d "${box.responses}/health"
printf '%s' "$line"`
	);
	await box.fake(
		'gh',
		`echo "gh $*" >> "${box.dir}/calls"
case "$1 $2" in "pr list") cat "${box.responses}/prs";; esac`
	);
	await openPrs([]);
	await health('oldsha0', '0123456');
});

afterEach(async () => {
	await box.remove();
});

describe('check-staging-deploy.sh', () => {
	it('waits until staging runs the pushed commit, then comments on its PR', async () => {
		await openPrs([
			{ number: 5, headRefOid: other },
			{ number: 6, headRefOid: sameShortSha },
			{ number: 7, headRefOid: sha }
		]);
		const result = await check();

		expect(result.code).toBe(0);
		expect(result.calls.filter((c) => c.includes('/api/health'))).toHaveLength(2);
		expect(result.comments).toEqual([
			'gh pr comment 7 --repo owner/repo --body Deployed 0123456 to https://staging.fit.example.com'
		]);
		expect(result.calls.at(-1)).toBe(result.comments[0]);
	});

	it('comments on each open PR that has the pushed commit as its head', async () => {
		await openPrs([
			{ number: 7, headRefOid: sha },
			{ number: 8, headRefOid: sha }
		]);
		const result = await check();

		expect(result.code).toBe(0);
		expect(result.comments.map((c) => c.split(' ')[3])).toEqual(['7', '8']);
	});

	it('passes without a comment when no open PR has the pushed commit as its head', async () => {
		await openPrs([{ number: 5, headRefOid: other }]);
		const result = await check();

		expect(result.code).toBe(0);
		expect(result.comments).toEqual([]);
		expect(result.output).toContain('No open PR');
	});

	it('fails when staging does not run the pushed commit after the last check', async () => {
		await openPrs([{ number: 7, headRefOid: sha }]);
		await health('oldsha0');
		const result = await check();

		expect(result.code).not.toBe(0);
		expect(result.comments).toEqual([]);
		expect(result.calls.filter((c) => c.includes('/api/health'))).toHaveLength(3);
		expect(result.output).toContain("still runs version 'oldsha0', not 0123456");
		expect(result.output).toContain('deploy log in Dokploy');
		expect(result.output).toContain('Autodeploy');
	});

	it('fails when GitHub does not answer with the open PRs', async () => {
		await box.fake('gh', `echo 'HTTP 502' >&2; exit 1`);
		const result = await check();

		expect(result.code).not.toBe(0);
		expect(result.output).toContain('HTTP 502');
	});

	it('keeps checking while the app is down during the deploy', async () => {
		await box.respond('health', 'Bad Gateway\n{"status":"ok","version":"0123456"}\n');
		const result = await check();

		expect(result.code).toBe(0);
	});

	it('accepts a staging URL with a slash at the end', async () => {
		await openPrs([{ number: 7, headRefOid: sha }]);
		const result = await check({ STAGING_URL: 'https://staging.fit.example.com/' });

		expect(result.code).toBe(0);
		expect(result.comments[0]).toMatch(/to https:\/\/staging\.fit\.example\.com$/);
	});

	it('says how to set the staging URL when it is missing, and calls nothing', async () => {
		const result = await check({ STAGING_URL: '' });

		expect(result.code).not.toBe(0);
		expect(result.output).toContain('STAGING_URL is not set');
		expect(result.output).toContain('gh variable set STAGING_URL');
		expect(result.calls).toEqual([]);
	});

	it.each(['SHA', 'GITHUB_REPOSITORY'])(
		'names the missing input %s and calls nothing',
		async (name) => {
			const result = await check({ [name]: '' });

			expect(result.code).not.toBe(0);
			expect(result.output).toContain(`${name} is not set`);
			expect(result.calls).toEqual([]);
		}
	);
});
