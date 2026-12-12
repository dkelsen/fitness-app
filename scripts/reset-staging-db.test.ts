import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { sandbox, type Sandbox } from './test-sandbox';

// Runs scripts/reset-staging-db.sh with a fake `curl` first on PATH. The fake plays
// Dokploy and the staging app: it answers each call from a file named
// <METHOD>_<procedure>[.<id>], where <id> is the applicationId or postgresId of a GET,
// and logs the call. /api/health of the staging app answers from GET_health. A file
// with more than one line gives the next line at each call, and keeps the last line.

const root = resolve(import.meta.dirname, '..');
const run = promisify(execFile);

let box: Sandbox;
let dir: string;
let bin: string;
let responses: string;

const env = {
	DOKPLOY_URL: 'https://dokploy.example.com/',
	DOKPLOY_API_KEY: 'dokploy-key-value',
	DOKPLOY_STAGING_APPLICATION_ID: 'app3',
	POLL_INTERVAL: '0',
	POLL_ATTEMPTS: '3'
};

const lines = (...answers: unknown[]) =>
	answers.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join('\n') + '\n';
const ok = (version: string) => ({ status: 'ok', version });
const before = { deploymentId: 'd1', status: 'done' };

// The deploys of the staging app in Dokploy, newest first, at each call of deployment.all.
const deployments = (...answers: unknown[][]) =>
	box.respond('GET_deployment.all.app3', lines(...answers));
// What staging's /api/health answers at each call.
const health = (...answers: unknown[]) => box.respond('GET_health', lines(...answers));

// One project with production (env1: app1, pg1) and staging (env2: app3, pg2).
async function servers() {
	await box.respond('GET_project.all', [
		{
			projectId: 'proj1',
			name: 'fitally',
			environments: [
				{
					environmentId: 'env1',
					name: 'production',
					isDefault: true,
					postgres: [{ postgresId: 'pg1', name: 'fitally-db' }],
					applications: [
						{ applicationId: 'app1', name: 'fitally' },
						{ applicationId: 'app2', name: 'fitally-backup' }
					]
				},
				{
					environmentId: 'env2',
					name: 'staging',
					isDefault: false,
					postgres: [{ postgresId: 'pg2', name: 'fitally-staging-db' }],
					applications: [{ applicationId: 'app3', name: 'fitally-staging' }]
				}
			]
		}
	]);
	await box.respond('GET_application.one.app1', {
		applicationId: 'app1',
		environmentId: 'env1',
		environment: { environmentId: 'env1', name: 'production', isDefault: true },
		branch: 'main',
		env: 'ORIGIN=https://fit.example.com\nDATABASE_URL=postgresql://fitally:db-password@fitally-db-abc123:5432/fitally'
	});
	await box.respond('GET_application.one.app3', {
		applicationId: 'app3',
		environmentId: 'env2',
		environment: { environmentId: 'env2', name: 'staging', isDefault: false },
		branch: 'my-feature',
		env: 'ORIGIN=https://staging.fit.example.com\nDATABASE_URL=postgresql://fitally:staging-db-password@fitally-staging-db-stg456:5432/fitally'
	});
	await box.respond('GET_postgres.one.pg1', {
		postgresId: 'pg1',
		environmentId: 'env1',
		appName: 'fitally-db-abc123',
		databasePassword: 'db-password'
	});
	await box.respond('GET_postgres.one.pg2', {
		postgresId: 'pg2',
		environmentId: 'env2',
		appName: 'fitally-staging-db-stg456',
		databasePassword: 'staging-db-password'
	});
	await box.respond('POST_postgres.rebuild', 'true');
	await box.respond('POST_application.deploy', 'true');
	await box.respond('GET_domain.byApplicationId.app3', [{ host: 'staging.fit.example.com' }]);
	// Staging runs abc1234 before and after the reset; the new deploy is d2.
	await health(ok('abc1234'));
	await deployments([before], [{ deploymentId: 'd2', status: 'done' }, before]);
}

beforeEach(async () => {
	box = await sandbox('fitally-reset-');
	({ dir, bin, responses } = box);
	await box.fake(
		'curl',
		`method=GET url="" body=""
while [ $# -gt 0 ]; do case "$1" in
  --request) method=$2; shift 2;;
  --header) h=$2; [ "\${h:0:1}" = @ ] && h=$(cat "\${h:1}")
    case "$h" in x-api-key:*) echo "$h" >> "${dir}/keys";; esac; shift 2;;
  --data-binary) body=$(cat); shift 2;;
  http*) url=$1; shift;;
  *) shift;;
esac; done
echo "$method $url $body" >> "${dir}/calls"
name=\${url%%\\?*}; name=\${name##*/}
case "$url" in *Id=*) name=$name.\${url##*Id=};; esac
file="${responses}/\${method}_$name"
[ -f "$file" ] || { echo '{"message":"not found"}'; exit 22; }
[ "$(cat "$file")" = fail ] && { echo '{"message":"failed"}'; exit 22; }
line=$(head -n 1 "$file")
[ "$(wc -l < "$file")" -gt 1 ] && sed -i.bak 1d "$file"
printf '%s' "$line"`
	);
});

afterEach(async () => {
	await box.remove();
});

function reset(overrides: Record<string, string> = {}) {
	return run('bash', [join(root, 'scripts/reset-staging-db.sh')], {
		env: { PATH: `${bin}:/usr/bin:/bin`, HOME: dir, ...env, ...overrides }
	});
}

const calls = () => box.calls();

// The stderr of a run that must fail.
async function stderrOf(running: ReturnType<typeof reset>) {
	const error = await running.then(
		() => undefined,
		(e: unknown) => e as { stderr: string }
	);
	expect(error, 'the script must fail').toBeDefined();
	return error!.stderr;
}

const posts = async () => (await calls()).filter((l) => l.startsWith('POST '));

describe('reset staging database script', () => {
	it('empties the staging database, then deploys staging again', async () => {
		await servers();

		const { stdout, stderr } = await reset();

		expect(await posts()).toEqual([
			'POST https://dokploy.example.com/api/postgres.rebuild {"postgresId":"pg2"}',
			'POST https://dokploy.example.com/api/application.deploy {"applicationId":"app3"}'
		]);
		expect(stdout + stderr).not.toContain('dokploy-key-value');
		expect(stdout + stderr).not.toContain('staging-db-password');
	});

	it('waits until the new deploy is done in Dokploy and staging answers with its version', async () => {
		await servers();
		await deployments(
			[before],
			[{ deploymentId: 'd2', status: 'running' }, before],
			[{ deploymentId: 'd2', status: 'done' }, before]
		);
		await health(ok('abc1234'), 'Bad Gateway', ok('abc1234'));

		const { stderr } = await reset({ POLL_ATTEMPTS: '5' });

		const log = await calls();
		// One call before the deploy, then one at each check: running, done, done.
		expect(log.filter((c) => c.includes('deployment.all'))).toHaveLength(4);
		// One check before the reset, then checks only after the new deploy is done.
		const checks = log.filter((c) => c.includes('staging.fit.example.com/api/health'));
		expect(checks).toHaveLength(3);
		expect(log.findIndex((c) => c.includes('/api/health'))).toBeLessThan(
			log.findIndex((c) => c.includes('postgres.rebuild'))
		);
		expect(stderr).toContain('Staging runs abc1234');
	});

	it('fails when the new deploy fails in Dokploy', async () => {
		await servers();
		await deployments([before], [{ deploymentId: 'd2', status: 'error' }, before]);

		const failed = reset();

		expect(await stderrOf(failed)).toContain('the deploy of the staging app failed');
		const checks = (await calls()).filter((c) => c.includes('/api/health'));
		expect(checks).toHaveLength(1);
	});

	it('does not take the deploy from before the reset for the new one', async () => {
		await servers();
		await deployments([before]);

		const failed = reset();

		expect(await stderrOf(failed)).toContain('did not finish');
		expect((await calls()).filter((c) => c.includes('/api/health'))).toHaveLength(1);
	});

	it('fails when staging does not answer after the new deploy', async () => {
		await servers();
		await health(ok('abc1234'), 'Bad Gateway');

		const failed = reset();

		expect(await stderrOf(failed)).toContain('does not answer');
		// One check before the reset, then POLL_ATTEMPTS checks.
		expect((await calls()).filter((c) => c.includes('/api/health'))).toHaveLength(4);
	});

	it('fails when staging answers with another version than before the reset', async () => {
		await servers();
		await health(ok('abc1234'), ok('fff0000'));

		const failed = reset();

		expect(await stderrOf(failed)).toContain('abc1234');
	});

	it('accepts any version when staging did not answer before the reset', async () => {
		await servers();
		await health('Bad Gateway', ok('fff0000'));

		const { stderr } = await reset();

		expect(stderr).toContain('Staging runs fff0000');
	});

	it('changes nothing when the staging app has no domain', async () => {
		await servers();
		await box.respond('GET_domain.byApplicationId.app3', []);

		const failed = reset();

		expect(await stderrOf(failed)).toContain('has no domain');
		expect(await posts()).toEqual([]);
	});

	it('changes nothing when the app ID is the production app', async () => {
		await servers();

		const failed = reset({ DOKPLOY_STAGING_APPLICATION_ID: 'app1' });

		expect(await stderrOf(failed)).toContain('not in the staging environment');
		expect(await posts()).toEqual([]);
	});

	it('changes nothing when the staging app uses another database', async () => {
		await servers();
		await box.respond('GET_application.one.app3', {
			applicationId: 'app3',
			environmentId: 'env2',
			environment: { environmentId: 'env2', name: 'staging', isDefault: false },
			env: 'DATABASE_URL=postgresql://fitally:db-password@fitally-db-abc123:5432/fitally'
		});

		const failed = reset();

		expect(await stderrOf(failed)).toContain('does not use the staging database');
		expect(await posts()).toEqual([]);
	});

	it('changes nothing when staging has no database', async () => {
		await servers();
		await box.respond('GET_project.all', [
			{
				name: 'fitally',
				environments: [
					{
						environmentId: 'env1',
						isDefault: true,
						postgres: [{ postgresId: 'pg1', name: 'fitally-db' }]
					},
					{ environmentId: 'env2', name: 'staging', isDefault: false, postgres: [] }
				]
			}
		]);

		const failed = reset();

		expect(await stderrOf(failed)).toContain('staging has no database fitally-staging-db');
		expect(await posts()).toEqual([]);
	});

	it('does not deploy when Dokploy fails to empty the database', async () => {
		await servers();
		await box.respond('POST_postgres.rebuild', 'fail');

		await expect(reset()).rejects.toThrow();
		expect(await posts()).toEqual([
			'POST https://dokploy.example.com/api/postgres.rebuild {"postgresId":"pg2"}'
		]);
	});

	it('sends the Dokploy API key with every call', async () => {
		await servers();

		await reset();

		const keys = (await readFile(join(dir, 'keys'), 'utf8')).split('\n').filter(Boolean);
		const dokploy = (await calls()).filter((c) => c.includes('dokploy.example.com'));
		expect(keys.length).toBe(dokploy.length);
		expect(new Set(keys)).toEqual(new Set(['x-api-key: dokploy-key-value']));
	});

	it('calls nothing when the Dokploy API key is not set', async () => {
		await servers();

		const failed = reset({ DOKPLOY_API_KEY: '' });

		expect(await stderrOf(failed)).toContain('DOKPLOY_API_KEY is not set');
		expect(await calls()).toEqual([]);
	});

	it('calls nothing when the staging app ID is not set', async () => {
		await servers();

		const failed = reset({ DOKPLOY_STAGING_APPLICATION_ID: '' });

		expect(await stderrOf(failed)).toContain('DOKPLOY_STAGING_APPLICATION_ID is not set');
		expect(await calls()).toEqual([]);
	});
});
