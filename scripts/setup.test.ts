import { execFile } from 'node:child_process';
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { variables } from '../src/env';

// Runs the setup script (scripts/setup.sh) with fake `curl`, `gh` and `age-keygen`
// first on PATH. The fake `curl` plays Cloudflare and Dokploy: it answers each call
// from a file named <METHOD>_<last part of the path>[.<applicationId>], and logs the call.
// A call for the staging environment (env2) or for a postgresId first tries the file
// <METHOD>_<last part of the path>.env2 or .<postgresId>. A call with the staging API
// key first tries the file <METHOD>_<last part of the path>.staging.

const root = resolve(import.meta.dirname, '..');
const run = promisify(execFile);

let dir: string;
let bin: string;
let responses: string;

const secrets = {
	GOOGLE_CLIENT_SECRET: 'google-secret-value',
	DOKPLOY_API_KEY: 'dokploy-key-value',
	DOKPLOY_STAGING_API_KEY: 'staging-key-value',
	CLOUDFLARE_API_TOKEN: 'cloudflare-token-value'
};
const env = {
	...secrets,
	FITALLY_DOMAIN: 'fit.example.com',
	ALLOWED_EMAIL: 'me@example.com',
	GOOGLE_CLIENT_ID: 'google-id',
	DOKPLOY_URL: 'https://dokploy.example.com/',
	CLOUDFLARE_ACCOUNT_ID: 'acct123',
	BACKUP_TIMEZONE: 'Europe/Vienna'
};

async function fake(name: string, script: string) {
	const path = join(bin, name);
	await writeFile(path, `#!/bin/bash\n${script}\n`);
	await chmod(path, 0o755);
}

async function respond(name: string, body: unknown) {
	await writeFile(join(responses, name), typeof body === 'string' ? body : JSON.stringify(body));
}

// A new Cloudflare account and a new Dokploy server: nothing exists yet.
async function emptyServers() {
	await respond('GET_fitally-backups', '404');
	await respond('GET_lifecycle', { success: true, result: { rules: [{ id: 'abort-multipart' }] } });
	await respond('GET_permission_groups', {
		success: true,
		result: [{ id: 'g2', name: 'Workers R2 Storage Bucket Item Write' }]
	});
	await respond('POST_tokens', { success: true, result: { id: 'token-id', value: 'token-value' } });
	await respond('GET_github.githubProviders', [{ githubId: 'gh1' }]);
	await respond('GET_project.all', []);
	await respond('POST_project.create', {
		projectId: 'proj1',
		environment: { environmentId: 'env1' }
	});
	await respond('POST_environment.create', { environmentId: 'env2', name: 'staging' });
	await respond('POST_postgres.create', { postgresId: 'pg1' });
	await respond('POST_postgres.create.env2', { postgresId: 'pg2' });
	await respond('GET_postgres.one', {
		databaseUser: 'fitally',
		databasePassword: 'db-password',
		appName: 'fitally-db-abc123',
		databaseName: 'fitally'
	});
	await respond('GET_postgres.one.pg2', {
		databaseUser: 'fitally',
		databasePassword: 'staging-db-password',
		appName: 'fitally-staging-db-stg456',
		databaseName: 'fitally'
	});
	await respond('GET_domain.byApplicationId.app1', []);
	await respond('GET_domain.byApplicationId.app3', []);
	await respond('GET_schedule.list', []);
	await respond('GET_project.all.staging', stagingView);
}

// What the staging API key sees: only the staging environment, its app and its database.
const stagingView = [
		{
			projectId: 'proj1',
			name: 'fitally',
			environments: [
				{
					environmentId: 'env2',
					name: 'staging',
					postgres: [{ postgresId: 'pg2', name: 'fitally-staging-db' }],
					applications: [{ applicationId: 'app3', name: 'fitally-staging' }]
				}
			]
		}
	];

beforeEach(async () => {
	dir = await mkdtemp(join(tmpdir(), 'fitally-setup-'));
	bin = join(dir, 'bin');
	responses = join(dir, 'responses');
	await mkdir(bin);
	await mkdir(responses);
	await fake(
		'curl',
		`method=GET url="" out="" wo="" body="" as=""
while [ $# -gt 0 ]; do case "$1" in
  --request) method=$2; shift 2;;
  --output) out=$2; shift 2;;
  --write-out) wo=$2; shift 2;;
  --header) h=$2; [ "\${h:0:1}" = @ ] && h=$(cat "\${h:1}")
    [ "$h" = "x-api-key: staging-key-value" ] && as=staging; shift 2;;
  --data-binary) body=$(cat); [ "$method" = GET ] && method=POST; shift 2;;
  http*) url=$1; shift;;
  *) shift;;
esac; done
echo "$method $url $body" >> "${dir}/calls"
name=\${url%%\\?*}; name=\${name##*/}
case "$url" in *applicationId=*) name=$name.\${url##*applicationId=};; esac
case "$name" in application.create) case "$body" in *fitally-backup*) name=$name.backup;; esac;; esac
special=""
case "$url" in *postgresId=*) special=$name.\${url##*postgresId=};; esac
case "$body" in *'"environmentId":"env2"'*) special=$name.env2;; esac
[ -n "$special" ] && [ -f "${responses}/\${method}_$special" ] && name=$special
[ -n "$as" ] && [ -f "${responses}/\${method}_$name.$as" ] && name=$name.$as
resp='{"success":true}'; [ -f "${responses}/\${method}_$name" ] && resp=$(cat "${responses}/\${method}_$name")
status=200; [ "$resp" = 404 ] && status=404
if [ -n "$out" ]; then printf '%s' "$resp" > "$out"; else printf '%s' "$resp"; fi
[ -z "$wo" ] || printf '%s' "$status"`
	);
	await fake('gh', `[ "$1" = auth ] && exit 0; echo "gh $* <- $(cat)" >> "${dir}/calls"`);
	await fake(
		'age-keygen',
		`echo "age-keygen $*" >> "${dir}/calls"
[ "$1" = -y ] && echo age1testpublic
[ "$1" = -o ] && echo AGE-SECRET-KEY-TEST > "$2"; true`
	);
	await respond('POST_application.create', { applicationId: 'app1' });
	await respond('POST_application.create.backup', { applicationId: 'app2' });
	await respond('POST_application.create.env2', { applicationId: 'app3' });
});

afterEach(async () => {
	await rm(dir, { recursive: true, force: true });
});

function setup(args: string[] = [], overrides: Record<string, string> = {}) {
	return run('bash', [join(root, 'scripts/setup.sh'), ...args], {
		env: {
			PATH: `${bin}:/usr/bin:/bin`,
			HOME: dir,
			TMPDIR: dir,
			AGE_KEY_FILE: join(dir, 'fitally-backup.key'),
			...env,
			...overrides
		}
	});
}

async function calls() {
	return readFile(join(dir, 'calls'), 'utf8').catch(() => '');
}

function expectNoSecrets(output: string) {
	for (const value of [
		...Object.values(secrets),
		'token-value',
		'db-password',
		'staging-db-password'
	]) {
		expect(output).not.toContain(value);
	}
}

describe('setup script', () => {
	it('calls nothing in a dry run and prints no secret', async () => {
		const { stdout, stderr } = await setup(['--dry-run']);

		expect(stderr).toContain('[dry-run] POST /api/schedule.create');
		expect(stderr).toContain('https://fit.example.com/api/auth/callback/google');
		expect(stderr).toContain('[dry-run] POST /api/environment.create {"name":"staging"');
		expect(stderr).toContain('"host":"staging.fit.example.com"');
		expect(stderr).toContain('https://staging.fit.example.com/api/auth/callback/google');
		expect(stderr).toContain('[dry-run] would set the secret DOKPLOY_STAGING_APPLICATION_ID');
		expect(stderr).toContain('[dry-run] would set the secret DOKPLOY_STAGING_API_KEY');
		expect(await calls()).toBe('');
		expectNoSecrets(stdout + stderr);
	});

	it('creates everything on new servers', async () => {
		await emptyServers();

		const { stdout, stderr } = await setup();

		const log = await calls();
		expect(log).toContain('POST https://api.cloudflare.com/client/v4/accounts/acct123/r2/buckets ');
		// The new lifecycle rule is added next to the rules that are there.
		expect(log).toContain('"rules":[{"id":"abort-multipart"},{"id":"expire-30d"');
		expect(log).toContain('com.cloudflare.edge.r2.bucket.acct123_eu_fitally-backups');
		expect(log).toContain(
			'DATABASE_URL=postgresql://fitally:db-password@fitally-db-abc123:5432/fitally'
		);
		expect(log).toContain('"applicationId":"app1","autoDeploy":false');
		expect(log).toContain('"applicationId":"app2","autoDeploy":false');
		expect(log).toContain('"dockerfile":"backup.Dockerfile"');
		expect(log).toContain('AGE_RECIPIENT=age1testpublic');
		// The S3 secret is the SHA-256 of the token value (R2 API tokens docs).
		expect(log).toContain(
			'R2_SECRET_ACCESS_KEY=e6c02a5742ea9d4de588eb9b9de7bed43dc17011552186bed3e98b2c5958ff4a'
		);
		expect(log).toContain('"cronExpression":"0 3 * * *"');
		expect(log).toContain(
			'gh secret set DOKPLOY_APPLICATION_ID --repo dkelsen/fitness-app <- app1'
		);
		expect(stderr).toContain('Put it in your password manager');
		expectNoSecrets(stdout + stderr);
	});

	it('creates staging next to production on new servers, with its own database', async () => {
		await emptyServers();

		const { stdout, stderr } = await setup();

		const log = (await calls()).split('\n');
		const start = log.findIndex((l) => l.includes('/api/environment.create'));
		expect(log[start]).toContain('{"name":"staging","projectId":"proj1"}');
		const staging = log.slice(start).filter((l) => l.startsWith('POST https://dokploy'));
		// Production is done before staging, and staging calls touch no production service.
		for (const call of staging) expect(call).not.toMatch(/"(env1|pg1|app1|app2)"/);
		const env = (line: string) =>
			(JSON.parse(line.slice(line.indexOf('{'))) as { env: string }).env.split('\n');
		const stagingEnv = env(staging.find((l) => l.includes('saveEnvironment'))!);
		const productionEnv = env(
			log.find((l) => l.includes('saveEnvironment') && l.includes('"app1"'))!
		);
		expect(stagingEnv).toEqual(
			expect.arrayContaining([
				'ORIGIN=https://staging.fit.example.com',
				'DATABASE_URL=postgresql://fitally:staging-db-password@fitally-staging-db-stg456:5432/fitally',
				'ALLOWED_EMAIL=me@example.com',
				'GOOGLE_CLIENT_ID=google-id',
				'GOOGLE_CLIENT_SECRET=google-secret-value'
			])
		);
		const authSecret = (vars: string[]) => vars.find((v) => v.startsWith('BETTER_AUTH_SECRET='));
		expect(authSecret(stagingEnv)).toBeDefined();
		expect(authSecret(stagingEnv)).not.toBe(authSecret(productionEnv));
		expect(staging).toContainEqual(
			expect.stringMatching(/postgres\.create .*"environmentId":"env2"/)
		);
		// Staging's services have their own names, so the dashboard never mixes them up.
		expect(staging).toContainEqual(
			expect.stringMatching(
				/postgres\.create \{"name":"fitally-staging-db","appName":"fitally-staging-db",/
			)
		);
		expect(staging).toContainEqual(
			expect.stringMatching(
				/application\.create \{"name":"fitally-staging","appName":"fitally-staging","environmentId":"env2"\}/
			)
		);
		expect(staging).toContainEqual(
			expect.stringMatching(/postgres\.deploy \{"postgresId":"pg2"\}/)
		);
		expect(staging).toContainEqual(expect.stringMatching(/"host":"staging\.fit\.example\.com"/));
		expect(staging).toContainEqual(
			expect.stringMatching(/saveGithubProvider \{"applicationId":"app3",.*"branch":"main"/)
		);
		expect(staging).toContainEqual(
			expect.stringMatching(/"applicationId":"app3","autoDeploy":false/)
		);
		expect(staging).toContainEqual(
			expect.stringMatching(/application\.deploy \{"applicationId":"app3"\}/)
		);
		// No backup service and no schedule for staging.
		expect(staging.filter((l) => l.includes('application.create'))).toHaveLength(1);
		expect(staging.filter((l) => l.includes('schedule.create'))).toHaveLength(0);
		expect(log).toContain(
			'gh secret set DOKPLOY_STAGING_APPLICATION_ID --repo dkelsen/fitness-app <- app3'
		);
		expect(log).toContain(
			'gh secret set DOKPLOY_STAGING_API_KEY --repo dkelsen/fitness-app <- staging-key-value'
		);
		expect(stderr).toContain('https://staging.fit.example.com/api/auth/callback/google');
		expectNoSecrets(stdout + stderr);
	});

	// Every variable the app or the backup job reads must be set by this script and
	// listed in .env.example, so a new variable can't be forgotten in production.
	it('sets every variable that the app and the backup job read', async () => {
		await emptyServers();
		await setup();

		const log = (await calls()).split('\n');
		const keysSetOn = (app: string) => {
			const line = log.find((l) => l.includes('saveEnvironment') && l.includes(`"${app}"`));
			const { env } = JSON.parse(line!.slice(line!.indexOf('{'))) as { env: string };
			return env.split('\n').map((pair) => pair.split('=')[0]);
		};
		const testOnly = ['GOOGLE_FAKE_URL'];
		const appVars = Object.keys(variables).filter((name) => !testOnly.includes(name));
		const backupScript = await readFile(join(root, 'scripts/backup.sh'), 'utf8');
		const backupVars = backupScript.match(/^for name in (.+); do$/m)![1].split(' ');
		const example = await readFile(join(root, '.env.example'), 'utf8');
		const exampleVars = [...example.matchAll(/^(?:# )?([A-Z][A-Z0-9_]*)=/gm)].map((m) => m[1]);

		expect(keysSetOn('app1').sort()).toEqual(appVars.sort());
		expect(keysSetOn('app2').sort()).toEqual(backupVars.sort());
		expect(keysSetOn('app3').sort()).toEqual(appVars.sort());
		expect(exampleVars.sort()).toEqual(
			[...new Set([...appVars, ...testOnly, ...backupVars])].sort()
		);
	});

	it('changes nothing when everything exists', async () => {
		await emptyServers();
		await respond('GET_fitally-backups', { success: true, result: {} });
		await respond('GET_lifecycle', { success: true, result: { rules: [{ id: 'expire-30d' }] } });
		await respond('GET_project.all', [
			{
				name: 'fitally',
				environments: [
					{
						environmentId: 'env1',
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
		const app = {
			sourceType: 'github',
			owner: 'dkelsen',
			repository: 'fitness-app',
			branch: 'main',
			githubId: 'gh1',
			buildType: 'dockerfile',
			autoDeploy: false
		};
		await respond('GET_application.one.app1', {
			...app,
			dockerfile: 'Dockerfile',
			env: 'ORIGIN=x\nDATABASE_URL=x\nALLOWED_EMAIL=x\nGOOGLE_CLIENT_ID=x\nGOOGLE_CLIENT_SECRET=x\nBETTER_AUTH_SECRET=x'
		});
		await respond('GET_application.one.app2', {
			...app,
			dockerfile: 'backup.Dockerfile',
			env: 'DATABASE_URL=x\nR2_ACCOUNT_ID=x\nR2_BUCKET=x\nAGE_RECIPIENT=x\nR2_ACCESS_KEY_ID=x\nR2_SECRET_ACCESS_KEY=x'
		});
		// Staging runs the branch that was deployed to it last, not main.
		await respond('GET_application.one.app3', {
			...app,
			branch: 'my-feature',
			dockerfile: 'Dockerfile',
			env: 'ORIGIN=x\nDATABASE_URL=x\nALLOWED_EMAIL=x\nGOOGLE_CLIENT_ID=x\nGOOGLE_CLIENT_SECRET=x\nBETTER_AUTH_SECRET=x'
		});
		await respond('GET_domain.byApplicationId.app1', [{ host: 'fit.example.com' }]);
		await respond('GET_domain.byApplicationId.app3', [{ host: 'staging.fit.example.com' }]);
		await respond('GET_schedule.list', [{ name: 'nightly backup' }]);
		await respond('GET_project.all.staging', stagingView);

		await setup([], { GOOGLE_CLIENT_ID: '', GOOGLE_CLIENT_SECRET: '', ALLOWED_EMAIL: '' });

		// Only reads: no POST or PUT, no new key, no new token. Only the GitHub secrets are set again.
		const log = await calls();
		expect(log).not.toMatch(/^(POST|PUT) /m);
		expect(log).toContain('gh secret set DOKPLOY_URL');
		expect(log).toContain(
			'gh secret set DOKPLOY_STAGING_APPLICATION_ID --repo dkelsen/fitness-app <- app3'
		);
		expect(log).toContain(
			'gh secret set DOKPLOY_STAGING_API_KEY --repo dkelsen/fitness-app <- staging-key-value'
		);
		expect(await calls()).not.toContain('age-keygen');
	});

	// The staging workflows run the code of any branch with the staging key. So the
	// key must not reach production.
	it('refuses a staging API key that sees production, and sets no secret', async () => {
		await emptyServers();
		await respond('GET_project.all.staging', [
			{
				projectId: 'proj1',
				name: 'fitally',
				environments: [
					{ environmentId: 'env1', name: 'production', postgres: [], applications: [] },
					...stagingView[0].environments
				]
			}
		]);

		const failed = setup();

		const error = await failed.then(
			() => undefined,
			(e: unknown) => e as { stderr: string }
		);
		expect(error, 'the script must fail').toBeDefined();
		expect(error!.stderr).toContain('staging API key');
		expect(await calls()).not.toContain('gh secret set');
		expectNoSecrets(error!.stderr);
	});

	it('refuses a staging API key that does not see the staging app', async () => {
		await emptyServers();
		await respond('GET_project.all.staging', [
			{
				projectId: 'proj1',
				name: 'fitally',
				environments: [{ ...stagingView[0].environments[0], applications: [] }]
			}
		]);

		await expect(setup()).rejects.toThrow(/staging API key/);
		expect(await calls()).not.toContain('gh secret set');
	});

	it('refuses the full API key as the staging API key', async () => {
		await emptyServers();

		await expect(setup([], { DOKPLOY_STAGING_API_KEY: 'dokploy-key-value' })).rejects.toThrow(
			/staging API key/
		);
		expect(await calls()).not.toContain('gh secret set');
	});

	it('gives a new staging app the sign-in settings of production, without asking', async () => {
		await emptyServers();
		await respond('GET_project.all', [
			{
				projectId: 'proj1',
				name: 'fitally',
				environments: [
					{
						environmentId: 'env1',
						isDefault: true,
						postgres: [{ postgresId: 'pg1', name: 'fitally-db' }],
						applications: [{ applicationId: 'app1', name: 'fitally' }]
					}
				]
			}
		]);
		await respond('GET_application.one.app1', {
			env: 'ORIGIN=x\nDATABASE_URL=x\nALLOWED_EMAIL=prod@example.com\nGOOGLE_CLIENT_ID=prod-id\nGOOGLE_CLIENT_SECRET=prod-secret\nBETTER_AUTH_SECRET=prod-auth'
		});

		// No terminal and no inputs: the script would fail if it asked.
		await setup([], { GOOGLE_CLIENT_ID: '', GOOGLE_CLIENT_SECRET: '', ALLOWED_EMAIL: '' });

		const line = (await calls())
			.split('\n')
			.find((l) => l.includes('saveEnvironment') && l.includes('"app3"'))!;
		const { env } = JSON.parse(line.slice(line.indexOf('{'))) as { env: string };
		expect(env.split('\n')).toEqual(
			expect.arrayContaining([
				'ALLOWED_EMAIL=prod@example.com',
				'GOOGLE_CLIENT_ID=prod-id',
				'GOOGLE_CLIENT_SECRET=prod-secret'
			])
		);
		expect(env).not.toContain('prod-auth');
		expect(await calls()).toContain(
			'POST https://dokploy.example.com/api/environment.create {"name":"staging","projectId":"proj1"}'
		);
	});

	it('sets production back to branch main on a rerun', async () => {
		await emptyServers();
		await respond('GET_project.all', [
			{
				name: 'fitally',
				environments: [
					{
						environmentId: 'env1',
						isDefault: true,
						applications: [{ applicationId: 'app1', name: 'fitally' }]
					}
				]
			}
		]);
		await respond('GET_application.one.app1', {
			sourceType: 'github',
			owner: 'dkelsen',
			repository: 'fitness-app',
			branch: 'my-feature',
			githubId: 'gh1'
		});

		await setup();

		expect(await calls()).toMatch(
			/^POST \S+\/api\/application\.saveGithubProvider \{"applicationId":"app1",[^\n]*"branch":"main"/m
		);
	});
});
