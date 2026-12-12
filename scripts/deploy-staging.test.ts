import { execFile } from 'node:child_process';
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

// Runs scripts/deploy-staging.sh with fake `curl` and `gh` first on PATH. Each fake
// logs its calls to the file `calls`. The fake `curl` plays Dokploy and the staging
// app: /api/health answers with the next line of the file `health` each time, and
// keeps the last line when the file runs out. The fake `gh pr list` prints the file
// `labelled`: the open PRs that have the label deploy-staging.

const script = resolve(import.meta.dirname, 'deploy-staging.sh');
const run = promisify(execFile);

const sha = '0123456789abcdef0123456789abcdef01234567';
const newer = 'fedcba9876543210fedcba9876543210fedcba98';
let dir: string;
let bin: string;

async function fake(name: string, body: string) {
	const path = join(bin, name);
	await writeFile(path, `#!/bin/bash\n${body}\n`);
	await chmod(path, 0o755);
}

async function health(...versions: string[]) {
	const lines = versions.map((v) => JSON.stringify({ status: 'ok', version: v }));
	await writeFile(join(dir, 'health'), lines.join('\n') + '\n');
}

async function heads(...shas: string[]) {
	await writeFile(join(dir, 'heads'), shas.join('\n') + '\n');
}

async function labelled(prs: { number: number; headRefName: string }[]) {
	await writeFile(join(dir, 'labelled'), JSON.stringify(prs));
}

async function deploy(env: Record<string, string>) {
	const base = {
		PATH: `${bin}:${process.env.PATH}`,
		HOME: dir,
		DOKPLOY_URL: 'https://dokploy.example.com/',
		DOKPLOY_STAGING_API_KEY: 'staging-key-value',
		DOKPLOY_STAGING_APPLICATION_ID: 'stg1',
		GITHUB_REPOSITORY: 'owner/repo',
		GITHUB_OUTPUT: join(dir, 'output'),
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
	const calls = await readFile(join(dir, 'calls'), 'utf8').catch(() => '');
	const githubOutput = await readFile(join(dir, 'output'), 'utf8').catch(() => '');
	return { code, output, calls: calls.split('\n').filter(Boolean), githubOutput };
}

beforeEach(async () => {
	dir = await mkdtemp(join(tmpdir(), 'fitally-deploy-staging-'));
	bin = join(dir, 'bin');
	await mkdir(bin);
	await fake(
		'curl',
		`method=GET url="" body=""
while [ $# -gt 0 ]; do case "$1" in
  --request) method=$2; shift 2;;
  --header) h=$2; [ "\${h:0:1}" = @ ] && h=$(cat "\${h:1}")
    case "$h" in "x-api-key: staging-key-value") auth=1;; esac; shift 2;;
  --data-binary) body=$(cat); shift 2;;
  http*) url=$1; shift;;
  *) shift;;
esac; done
echo "curl $method $url $body" >> "${dir}/calls"
case "$url" in
  */api/health)
    line=$(head -n 1 "${dir}/health")
    [ "$(wc -l < "${dir}/health")" -gt 1 ] && sed -i.bak 1d "${dir}/health"
    printf '%s' "$line";;
  https://dokploy.example.com/api/*)
    [ "$auth" = 1 ] || { echo 'no api key' >&2; exit 22; }
    case "$url" in
      *domain.byApplicationId*) printf '%s' '[{"host":"staging.fit.example.com"}]';;
      *) printf '%s' '{"success":true}';;
    esac;;
  *) exit 6;;
esac`
	);
	await fake(
		'gh',
		`echo "gh $*" >> "${dir}/calls"
case "$1 $2" in
  "pr list") cat "${dir}/labelled";;
esac`
	);
	// The fake `git ls-remote` prints the next line of the file `heads` each time (the
	// last commit of the branch on GitHub), and keeps the last line.
	await fake(
		'git',
		`echo "git $*" >> "${dir}/calls"
line=$(head -n 1 "${dir}/heads")
[ "$(wc -l < "${dir}/heads")" -gt 1 ] && sed -i.bak 1d "${dir}/heads"
printf '%s\\trefs/heads/branch\\n' "$line"`
	);
	await labelled([]);
	await health('oldsha0', '0123456');
	await heads(sha);
});

afterEach(async () => {
	await rm(dir, { recursive: true, force: true });
});

describe('deploy-staging.sh', () => {
	it('points the staging app at the branch, deploys it, and waits until it runs the new SHA', async () => {
		const result = await deploy({ BRANCH: 'feat/12-sync' });

		expect(result.code).toBe(0);
		const dokploy = result.calls.filter((c) => c.includes('dokploy.example.com'));
		expect(dokploy).toEqual([
			'curl GET https://dokploy.example.com/api/domain.byApplicationId?applicationId=stg1 ',
			'curl POST https://dokploy.example.com/api/application.update {"applicationId":"stg1","branch":"feat/12-sync"}',
			'curl POST https://dokploy.example.com/api/application.deploy {"applicationId":"stg1","title":"feat/12-sync 0123456"}'
		]);
		// It checks the health of the staging app until the short SHA shows.
		const checks = result.calls.filter((c) => c.includes('staging.fit.example.com/api/health'));
		expect(checks).toHaveLength(2);
		expect(result.githubOutput).toContain('url=https://staging.fit.example.com\n');
	});

	it('calls Dokploy with the staging-only key, never with the full key', async () => {
		// The fake Dokploy answers only the staging key.
		const result = await deploy({ BRANCH: 'feat/12-sync', DOKPLOY_API_KEY: 'full-key-value' });

		expect(result.code).toBe(0);
		expect(result.output).not.toContain('staging-key-value');
	});

	it('fails when the staging app does not run the new SHA after the last check', async () => {
		await health('oldsha0');
		const result = await deploy({ BRANCH: 'feat/12-sync', PR: '7' });

		expect(result.code).not.toBe(0);
		expect(result.calls.join('\n')).not.toContain('gh pr comment 7');
		expect(result.calls.filter((c) => c.includes('/api/health'))).toHaveLength(3);
		expect(result.output).toContain('0123456');
		expect(result.output).toContain('oldsha0');
	});

	it('comments on the PR with the staging URL and the short SHA after the deploy', async () => {
		const result = await deploy({ BRANCH: 'feat/12-sync', PR: '7' });

		expect(result.code).toBe(0);
		const comments = result.calls.filter((c) => c.startsWith('gh pr comment'));
		expect(comments).toEqual([
			'gh pr comment 7 --repo owner/repo --body Deployed 0123456 to https://staging.fit.example.com'
		]);
		// The comment comes after the app runs the new SHA.
		expect(result.calls.at(-1)).toBe(comments[0]);
	});

	it('takes the label from the PR that was on staging before, and comments there', async () => {
		await labelled([
			{ number: 5, headRefName: 'feat/5-old' },
			{ number: 7, headRefName: 'feat/12-sync' }
		]);
		const result = await deploy({ BRANCH: 'feat/12-sync', PR: '7' });

		expect(result.code).toBe(0);
		const gh = result.calls.filter((c) => c.startsWith('gh'));
		expect(gh).toEqual([
			'gh pr list --repo owner/repo --label deploy-staging --state open --json number,headRefName',
			'gh pr edit 5 --repo owner/repo --remove-label deploy-staging',
			'gh pr comment 5 --repo owner/repo --body Replaced on staging by #7.',
			'gh pr comment 7 --repo owner/repo --body Deployed 0123456 to https://staging.fit.example.com'
		]);
		// The old PR loses the label before the deploy, so its next push does not deploy.
		const deployCall = result.calls.findIndex((c) => c.includes('application.deploy'));
		const removeCall = result.calls.findIndex((c) => c.includes('--remove-label'));
		expect(removeCall).toBeLessThan(deployCall);
	});

	it('takes the label from a PR when a manual run deploys another branch', async () => {
		await labelled([{ number: 5, headRefName: 'feat/5-old' }]);
		const result = await deploy({ BRANCH: 'fix/no-pr' });

		expect(result.code).toBe(0);
		expect(result.calls.filter((c) => c.startsWith('gh pr'))).toEqual([
			'gh pr list --repo owner/repo --label deploy-staging --state open --json number,headRefName',
			'gh pr edit 5 --repo owner/repo --remove-label deploy-staging',
			'gh pr comment 5 --repo owner/repo --body Replaced on staging by the branch fix/no-pr.'
		]);
	});

	it('keeps the label of the PR whose branch a manual run deploys', async () => {
		await labelled([{ number: 5, headRefName: 'feat/5-old' }]);
		const result = await deploy({ BRANCH: 'feat/5-old' });

		expect(result.code).toBe(0);
		expect(result.calls.filter((c) => c.startsWith('gh pr'))).toEqual([
			'gh pr list --repo owner/repo --label deploy-staging --state open --json number,headRefName'
		]);
	});

	it.each(['feat/x";rm -rf', 'a b', '$(id)', '-dash', ''])(
		'refuses the branch name %j and calls nothing',
		async (branch) => {
			const result = await deploy({ BRANCH: branch });

			expect(result.code).not.toBe(0);
			expect(result.calls).toEqual([]);
		}
	);

	it.each([
		'DOKPLOY_URL',
		'DOKPLOY_STAGING_API_KEY',
		'DOKPLOY_STAGING_APPLICATION_ID',
		'BRANCH',
		'SHA',
		'GITHUB_REPOSITORY'
	])('names the missing input %s and calls nothing', async (name) => {
		const result = await deploy({ BRANCH: 'feat/12-sync', [name]: '' });

		expect(result.code).not.toBe(0);
		expect(result.output).toContain(`${name} is not set`);
		expect(result.calls).toEqual([]);
	});

	it('refuses a PR that is not a number and calls nothing', async () => {
		const result = await deploy({ BRANCH: 'feat/12-sync', PR: '7 --body x' });

		expect(result.code).not.toBe(0);
		expect(result.calls).toEqual([]);
	});

	it('fails when the staging app has no domain in Dokploy', async () => {
		await fake('curl', `echo "curl $*" >> "${dir}/calls"; printf '[]'`);
		const result = await deploy({ BRANCH: 'feat/12-sync' });

		expect(result.code).not.toBe(0);
		expect(result.output).toContain('scripts/setup.sh');
		expect(result.calls.join('\n')).not.toContain('application.deploy');
	});

	it('stops with success and changes nothing when the branch already has a newer commit', async () => {
		await labelled([{ number: 5, headRefName: 'feat/5-old' }]);
		await heads(newer);
		const result = await deploy({ BRANCH: 'feat/12-sync', PR: '7' });

		expect(result.code).toBe(0);
		expect(result.output).toContain('superseded by fedcba9');
		expect(result.calls.join('\n')).not.toContain('application.deploy');
		expect(result.calls.join('\n')).not.toContain('gh pr edit');
		expect(result.calls.join('\n')).not.toContain('gh pr comment');
	});

	it('stops with success when the branch moves on while it waits', async () => {
		await health('oldsha0');
		await heads(sha, sha, newer);
		const result = await deploy({ BRANCH: 'feat/12-sync', PR: '7', POLL_ATTEMPTS: '10' });

		expect(result.code).toBe(0);
		expect(result.output).toContain('superseded by fedcba9');
		expect(result.calls.join('\n')).toContain('application.deploy');
		// The run for the newer commit comments when that commit runs.
		expect(result.calls.join('\n')).not.toContain('gh pr comment 7');
		expect(result.calls.filter((c) => c.includes('/api/health')).length).toBeLessThan(10);
	});

	it('stops with success when staging already runs a newer commit of the branch', async () => {
		await health('fedcba9');
		await heads(sha, newer);
		const result = await deploy({ BRANCH: 'feat/12-sync', PR: '7', POLL_ATTEMPTS: '10' });

		expect(result.code).toBe(0);
		expect(result.output).toContain('superseded by fedcba9');
		expect(result.calls.filter((c) => c.includes('/api/health'))).toHaveLength(1);
	});

	it('asks GitHub for the last commit of the branch it deploys', async () => {
		const result = await deploy({ BRANCH: 'feat/12-sync' });

		expect(result.code).toBe(0);
		expect(result.calls).toContainEqual('git ls-remote origin refs/heads/feat/12-sync');
	});

	it('keeps checking while the app is down during the deploy', async () => {
		await writeFile(join(dir, 'health'), 'Bad Gateway\n{"status":"ok","version":"0123456"}\n');
		const result = await deploy({ BRANCH: 'feat/12-sync' });

		expect(result.code).toBe(0);
	});
});
