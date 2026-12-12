import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { sandbox, type Sandbox } from './test-sandbox';

// Runs scripts/deploy-staging.sh with fake `curl` and `gh` first on PATH. Each fake
// logs its calls to the file `calls`. The fake `curl` plays Dokploy and the staging
// app: /api/health answers with the next line of the response `health` each time,
// and keeps the last line when the file runs out. The fake `gh pr list` prints the
// response `labelled`: the open PRs that have the label deploy-staging. The fake
// `gh pr view N` prints the response `labels.N`: the labels that PR N has now.

const script = resolve(import.meta.dirname, 'deploy-staging.sh');
const run = promisify(execFile);

const sha = '0123456789abcdef0123456789abcdef01234567';
const newer = 'fedcba9876543210fedcba9876543210fedcba98';
let box: Sandbox;
let dir: string;
let bin: string;
let responses: string;

async function health(...versions: string[]) {
	const lines = versions.map((v) => JSON.stringify({ status: 'ok', version: v }));
	await box.respond('health', lines.join('\n') + '\n');
}

async function heads(...shas: string[]) {
	await box.respond('heads', shas.join('\n') + '\n');
}

async function labelled(prs: { number: number; headRefName: string }[]) {
	await box.respond('labelled', prs);
}

async function deploy(env: Record<string, string>) {
	const base = {
		PATH: `${bin}:${process.env.PATH}`,
		HOME: dir,
		DOKPLOY_URL: 'https://dokploy.example.com/',
		DOKPLOY_API_KEY: 'dokploy-key-value',
		DOKPLOY_STAGING_APPLICATION_ID: 'stg1',
		GITHUB_REPOSITORY: 'owner/repo',
		GITHUB_OUTPUT: join(dir, 'output'),
		SHA: sha,
		PR: '7',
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
	const githubOutput = await readFile(join(dir, 'output'), 'utf8').catch(() => '');
	return { code, output, calls: await box.calls(), githubOutput };
}

beforeEach(async () => {
	box = await sandbox('fitally-deploy-staging-');
	({ dir, bin, responses } = box);
	await box.fake(
		'curl',
		`method=GET url="" body=""
while [ $# -gt 0 ]; do case "$1" in
  --request) method=$2; shift 2;;
  --header) h=$2; [ "\${h:0:1}" = @ ] && h=$(cat "\${h:1}")
    case "$h" in "x-api-key: dokploy-key-value") auth=1;; esac; shift 2;;
  --data-binary) body=$(cat); shift 2;;
  http*) url=$1; shift;;
  *) shift;;
esac; done
echo "curl $method $url $body" >> "${dir}/calls"
case "$url" in
  */api/health)
    line=$(head -n 1 "${responses}/health")
    [ "$(wc -l < "${responses}/health")" -gt 1 ] && sed -i.bak 1d "${responses}/health"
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
	await box.fake(
		'gh',
		`echo "gh $*" >> "${dir}/calls"
case "$1 $2" in
  "pr list") cat "${responses}/labelled";;
  "pr view") cat "${responses}/labels.$3";;
esac`
	);
	// The fake `git ls-remote` prints the next line of the response `heads` each time (the
	// last commit of the branch on GitHub), and keeps the last line.
	await box.fake(
		'git',
		`echo "git $*" >> "${dir}/calls"
line=$(head -n 1 "${responses}/heads")
[ "$(wc -l < "${responses}/heads")" -gt 1 ] && sed -i.bak 1d "${responses}/heads"
printf '%s\\trefs/heads/branch\\n' "$line"`
	);
	await labelled([]);
	await box.respond('labels.7', { labels: [{ name: 'bug' }, { name: 'deploy-staging' }] });
	await health('oldsha0', '0123456');
	await heads(sha);
});

afterEach(async () => {
	await box.remove();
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
			'gh pr view 7 --repo owner/repo --json labels',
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

	it('stops with success and changes nothing when the PR no longer has the label', async () => {
		// A later run labelled PR 5 and took the label from PR 7 while this run waited.
		await labelled([{ number: 5, headRefName: 'feat/5-new' }]);
		await box.respond('labels.7', { labels: [{ name: 'bug' }] });
		const result = await deploy({ BRANCH: 'feat/12-sync', PR: '7' });

		expect(result.code).toBe(0);
		expect(result.output).toContain('no longer has the label deploy-staging');
		const calls = result.calls.join('\n');
		expect(calls).not.toContain('gh pr edit');
		expect(calls).not.toContain('gh pr comment');
		expect(calls).not.toContain('application.update');
		expect(calls).not.toContain('application.deploy');
	});

	it('fails and changes nothing when GitHub does not answer with the labels of the PR', async () => {
		await labelled([{ number: 5, headRefName: 'feat/5-old' }]);
		await box.fake(
			'gh',
			`echo "gh $*" >> "${dir}/calls"
case "$1 $2" in
  "pr list") cat "${responses}/labelled";;
  "pr view") echo 'HTTP 502' >&2; exit 1;;
esac`
		);
		const result = await deploy({ BRANCH: 'feat/12-sync', PR: '7' });

		expect(result.code).not.toBe(0);
		const calls = result.calls.join('\n');
		expect(calls).not.toContain('gh pr edit');
		expect(calls).not.toContain('application.deploy');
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
		'DOKPLOY_API_KEY',
		'DOKPLOY_STAGING_APPLICATION_ID',
		'BRANCH',
		'SHA',
		'PR',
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
		await box.fake('curl', `echo "curl $*" >> "${dir}/calls"; printf '[]'`);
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
		await box.respond('health', 'Bad Gateway\n{"status":"ok","version":"0123456"}\n');
		const result = await deploy({ BRANCH: 'feat/12-sync' });

		expect(result.code).toBe(0);
	});
});
