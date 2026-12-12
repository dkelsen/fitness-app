import { execFile } from 'node:child_process';
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

// Runs scripts/reset-staging-db.sh with a fake `curl` first on PATH. The fake plays
// Dokploy: it answers each call from a file named <METHOD>_<procedure>[.<id>], where
// <id> is the applicationId or postgresId of a GET, and logs the call.

const root = resolve(import.meta.dirname, '..');
const run = promisify(execFile);

let dir: string;
let bin: string;
let responses: string;

const env = {
	DOKPLOY_URL: 'https://dokploy.example.com/',
	DOKPLOY_STAGING_API_KEY: 'staging-key-value',
	DOKPLOY_STAGING_APPLICATION_ID: 'app3'
};

async function respond(name: string, body: unknown) {
	await writeFile(join(responses, name), typeof body === 'string' ? body : JSON.stringify(body));
}

// One project with production (env1: app1, pg1) and staging (env2: app3, pg2).
async function servers() {
	await respond('GET_project.all', [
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
	await respond('GET_application.one.app1', {
		applicationId: 'app1',
		environmentId: 'env1',
		environment: { environmentId: 'env1', name: 'production', isDefault: true },
		branch: 'main',
		env: 'ORIGIN=https://fit.example.com\nDATABASE_URL=postgresql://fitally:db-password@fitally-db-abc123:5432/fitally'
	});
	await respond('GET_application.one.app3', {
		applicationId: 'app3',
		environmentId: 'env2',
		environment: { environmentId: 'env2', name: 'staging', isDefault: false },
		branch: 'my-feature',
		env: 'ORIGIN=https://staging.fit.example.com\nDATABASE_URL=postgresql://fitally:staging-db-password@fitally-staging-db-stg456:5432/fitally'
	});
	await respond('GET_postgres.one.pg1', {
		postgresId: 'pg1',
		environmentId: 'env1',
		appName: 'fitally-db-abc123',
		databasePassword: 'db-password'
	});
	await respond('GET_postgres.one.pg2', {
		postgresId: 'pg2',
		environmentId: 'env2',
		appName: 'fitally-staging-db-stg456',
		databasePassword: 'staging-db-password'
	});
	await respond('POST_postgres.rebuild', 'true');
	await respond('POST_application.deploy', 'true');
}

beforeEach(async () => {
	dir = await mkdtemp(join(tmpdir(), 'fitally-reset-'));
	bin = join(dir, 'bin');
	responses = join(dir, 'responses');
	await mkdir(bin);
	await mkdir(responses);
	await writeFile(
		join(bin, 'curl'),
		`#!/bin/bash
method=GET url="" body=""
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
cat "$file"
`
	);
	await chmod(join(bin, 'curl'), 0o755);
});

afterEach(async () => {
	await rm(dir, { recursive: true, force: true });
});

function reset(overrides: Record<string, string> = {}) {
	return run('bash', [join(root, 'scripts/reset-staging-db.sh')], {
		env: { PATH: `${bin}:/usr/bin:/bin`, HOME: dir, ...env, ...overrides }
	});
}

async function calls() {
	return (await readFile(join(dir, 'calls'), 'utf8').catch(() => '')).split('\n').filter(Boolean);
}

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
		expect(stdout + stderr).not.toContain('staging-key-value');
		expect(stdout + stderr).not.toContain('staging-db-password');
	});

	it('changes nothing when the app ID is the production app', async () => {
		await servers();

		const failed = reset({ DOKPLOY_STAGING_APPLICATION_ID: 'app1' });

		expect(await stderrOf(failed)).toContain('not in the staging environment');
		expect(await posts()).toEqual([]);
	});

	it('changes nothing when the staging app uses another database', async () => {
		await servers();
		await respond('GET_application.one.app3', {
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
		await respond('GET_project.all', [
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
		await respond('POST_postgres.rebuild', 'fail');

		await expect(reset()).rejects.toThrow();
		expect(await posts()).toEqual([
			'POST https://dokploy.example.com/api/postgres.rebuild {"postgresId":"pg2"}'
		]);
	});

	it('calls Dokploy with the staging-only key, never with the full key', async () => {
		await servers();

		await reset({ DOKPLOY_API_KEY: 'full-key-value' });

		const keys = (await readFile(join(dir, 'keys'), 'utf8')).split('\n').filter(Boolean);
		expect(keys.length).toBe((await calls()).length);
		expect(new Set(keys)).toEqual(new Set(['x-api-key: staging-key-value']));
	});

	it('calls nothing when the staging API key is not set', async () => {
		await servers();

		const failed = reset({ DOKPLOY_STAGING_API_KEY: '', DOKPLOY_API_KEY: 'full-key-value' });

		expect(await stderrOf(failed)).toContain('DOKPLOY_STAGING_API_KEY is not set');
		expect(await calls()).toEqual([]);
	});

	it('calls nothing when the staging app ID is not set', async () => {
		await servers();

		const failed = reset({ DOKPLOY_STAGING_APPLICATION_ID: '' });

		expect(await stderrOf(failed)).toContain('DOKPLOY_STAGING_APPLICATION_ID is not set');
		expect(await calls()).toEqual([]);
	});
});
