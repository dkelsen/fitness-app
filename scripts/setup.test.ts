import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { variables } from '../src/env';
import { sandbox, type Sandbox } from './test-sandbox';

const root = resolve(import.meta.dirname, '..');
const run = promisify(execFile);

let box: Sandbox;
let dir: string;
let bin: string;
let responses: string;

const secrets = {
	GOOGLE_CLIENT_SECRET: 'google-secret-value',
	DOKPLOY_API_KEY: 'dokploy-key-value',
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

const fake = (name: string, script: string) => box.fake(name, script);
const respond = (name: string, body: unknown) => box.respond(name, body);

const selectedBranches = { protected_branches: false, custom_branch_policies: true };
const onlyMain = [{ id: 1, name: 'main', type: 'branch' }];
const deploySecrets = [
	'DOKPLOY_URL',
	'DOKPLOY_API_KEY',
	'DOKPLOY_APPLICATION_ID',
	'DOKPLOY_STAGING_APPLICATION_ID'
];

type GithubState = {
	refs: { ref: string }[];
	environment: { name: string; deployment_branch_policy: object | null } | null;
	policies: { id: number; name: string; type: string }[];
	secrets: { name: string }[];
};
const github = (state: Partial<GithubState> = {}) =>
	respond('gh_state', { refs: [], environment: null, policies: [], secrets: [], ...state });
const githubIsSetUp = {
	refs: [{ ref: 'refs/heads/staging' }],
	environment: { name: 'dokploy', deployment_branch_policy: selectedBranches },
	policies: onlyMain
};
const githubState = async () =>
	JSON.parse(await readFile(join(responses, 'gh_state'), 'utf8')) as GithubState;

async function emptyServers() {
	await github();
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
}

beforeEach(async () => {
	box = await sandbox('fitally-setup-');
	({ dir, bin, responses } = box);
	await fake(
		'curl',
		`method=GET url="" out="" wo="" body=""
while [ $# -gt 0 ]; do case "$1" in
  --request) method=$2; shift 2;;
  --output) out=$2; shift 2;;
  --write-out) wo=$2; shift 2;;
  --header) shift 2;;
  --data-binary) IFS= read -r -d '' body || true; [ "$method" = GET ] && method=POST; shift 2;;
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
resp='{"success":true}'; [ -f "${responses}/\${method}_$name" ] && { IFS= read -r -d '' resp < "${responses}/\${method}_$name" || true; }
status=200; [ "$resp" = 404 ] && status=404
if [ -n "$out" ]; then printf '%s' "$resp" > "$out"; else printf '%s' "$resp"; fi
[ -z "$wo" ] || printf '%s' "$status"`
	);
	await fake(
		'gh',
		`[ "$1" = auth ] && exit 0
in=""
case "$*" in "secret set"*|*"--input -"*) in=$(cat);; esac
echo "gh $* <- $in" >> "${dir}/calls"
[ "$1" = api ] || exit 0
shift; method=GET; path=""; fields='{}'
while [ $# -gt 0 ]; do case "$1" in
  --method) method=$2; shift 2;;
  --input) shift 2;;
  -f) fields=$(jq -nc --argjson all "$fields" --arg f "$2" '$all + {($f | split("=")[0]): ($f | split("=")[1:] | join("="))}'); shift 2;;
  *) path=$1; shift;;
esac; done
call="$method \${path#repos/dkelsen/fitness-app/}"
broken=$(cat "${responses}/gh_broken" 2>/dev/null)
[ -n "$broken" ] && case "$call" in $broken) echo 'gh: HTTP 500' >&2; exit 1;; esac
ignored=$(cat "${responses}/gh_ignored" 2>/dev/null)
[ "$call" = "$ignored" ] && exit 0
state="${responses}/gh_state"
answer() { jq -c "$1" "$state"; }
change() { jq -c "$@" "$state" > "$state.new" && mv "$state.new" "$state"; }
case "$call" in
  "GET git/matching-refs/heads/staging") answer .refs;;
  "GET git/ref/heads/main") echo '{"object":{"sha":"main-head-sha"}}';;
  "POST git/refs") ;;
  "GET environments?per_page=100") answer '{environments: (if .environment then [.environment] else [] end)}';;
  "GET environments/dokploy") answer .environment;;
  "PUT environments/dokploy") change --argjson b "$in" '.environment = ({name: "dokploy"} + $b)';;
  "GET environments/dokploy/deployment-branch-policies?per_page=100") answer '{branch_policies: .policies}';;
  "POST environments/dokploy/deployment-branch-policies") change --argjson f "$fields" '.policies += [{id: 9} + $f]';;
  "DELETE environments/dokploy/deployment-branch-policies/"*) change --argjson id "\${call##*/}" '.policies |= map(select(.id != $id))';;
  "GET actions/secrets?per_page=100") answer '{secrets: .secrets}';;
  *) echo "unexpected gh api $call" >&2; exit 1;;
esac`
	);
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
	await box.remove();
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

const completeStagingEnv =
	'ORIGIN=x\nDATABASE_URL=x\nALLOWED_EMAIL=x\nGOOGLE_CLIENT_ID=x\nGOOGLE_CLIENT_SECRET=x\nBETTER_AUTH_SECRET=x\nSYNC_FRESH_START=x';

async function everythingExists(stagingEnv: string, staging: object = {}) {
	await emptyServers();
	await github(githubIsSetUp);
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
	await respond('GET_application.one.app3', {
		...app,
		branch: 'staging',
		autoDeploy: true,
		triggerType: 'push',
		watchPaths: null,
		...staging,
		dockerfile: 'Dockerfile',
		env: stagingEnv
	});
	await respond('GET_domain.byApplicationId.app1', [{ host: 'fit.example.com' }]);
	await respond('GET_domain.byApplicationId.app3', [{ host: 'staging.fit.example.com' }]);
	await respond('GET_schedule.list', [{ name: 'nightly backup' }]);
}

describe('setup script', { timeout: 15_000 }, () => {
	it('calls nothing in a dry run and prints no secret', async () => {
		const { stdout, stderr } = await setup(['--dry-run']);

		expect(stderr).toContain('[dry-run] POST /api/schedule.create');
		expect(stderr).toContain('https://fit.example.com/api/auth/callback/google');
		expect(stderr).toContain('[dry-run] POST /api/environment.create {"name":"staging"');
		expect(stderr).toContain('"host":"staging.fit.example.com"');
		expect(stderr).toContain('https://staging.fit.example.com/api/auth/callback/google');
		expect(stderr).toContain('[dry-run] would create the branch staging');
		expect(stderr).toMatch(/saveGithubProvider \{[^\n]*"branch":"staging"/);
		expect(stderr).toContain('"autoDeploy":true');
		expect(stderr).toContain('[dry-run] would let only the branch main use the environment');
		expect(stderr).toContain('[dry-run] would set the secret DOKPLOY_STAGING_APPLICATION_ID');
		expect(stderr).toContain('[dry-run] would delete the repository secret DOKPLOY_API_KEY');
		expect(stderr).toContain(
			'[dry-run] would set the variable STAGING_URL to https://staging.fit.example.com'
		);
		expect(stderr).not.toContain('DOKPLOY_STAGING_API_KEY');
		expect(await calls()).toBe('');
		expectNoSecrets(stdout + stderr);
	});

	it('creates everything on new servers', async () => {
		await emptyServers();

		const { stdout, stderr } = await setup();

		const log = await calls();
		expect(log).toContain('POST https://api.cloudflare.com/client/v4/accounts/acct123/r2/buckets ');
		expect(log).toContain('"rules":[{"id":"abort-multipart"},{"id":"expire-30d"');
		expect(log).toContain('com.cloudflare.edge.r2.bucket.acct123_eu_fitally-backups');
		expect(log).toContain(
			'DATABASE_URL=postgresql://fitally:db-password@fitally-db-abc123:5432/fitally'
		);
		expect(log).toContain('"applicationId":"app1","autoDeploy":false');
		expect(log).toContain('"applicationId":"app2","autoDeploy":false');
		expect(log).toContain('"dockerfile":"backup.Dockerfile"');
		expect(log).toContain('AGE_RECIPIENT=age1testpublic');
		expect(log).toContain(
			'R2_SECRET_ACCESS_KEY=e6c02a5742ea9d4de588eb9b9de7bed43dc17011552186bed3e98b2c5958ff4a'
		);
		expect(log).toContain('"cronExpression":"0 3 * * *"');
		expect(log).toContain(
			'gh secret set DOKPLOY_APPLICATION_ID --env dokploy --repo dkelsen/fitness-app <- app1'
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
				'GOOGLE_CLIENT_SECRET=google-secret-value',
				'SYNC_FRESH_START=1'
			])
		);
		expect([...stagingEnv, ...productionEnv].filter((v) => v.startsWith('SYNC_CHECK='))).toEqual(
			[]
		);
		expect(productionEnv.filter((v) => v.startsWith('SYNC_FRESH_START='))).toEqual([]);
		const authSecret = (vars: string[]) => vars.find((v) => v.startsWith('BETTER_AUTH_SECRET='));
		expect(authSecret(stagingEnv)).toBeDefined();
		expect(authSecret(stagingEnv)).not.toBe(authSecret(productionEnv));
		expect(staging).toContainEqual(
			expect.stringMatching(/postgres\.create .*"environmentId":"env2"/)
		);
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
			expect.stringMatching(/saveGithubProvider \{"applicationId":"app3",.*"branch":"staging"/)
		);
		expect(staging).toContainEqual(
			expect.stringMatching(/"applicationId":"app3","autoDeploy":true/)
		);
		expect(staging).toContainEqual(
			expect.stringMatching(/application\.deploy \{"applicationId":"app3"\}/)
		);
		expect(staging.filter((l) => l.includes('application.create'))).toHaveLength(1);
		expect(staging.filter((l) => l.includes('schedule.create'))).toHaveLength(0);
		expect(log).toContain(
			'gh secret set DOKPLOY_STAGING_APPLICATION_ID --env dokploy --repo dkelsen/fitness-app <- app3'
		);
		expect(log).not.toContain('DOKPLOY_STAGING_API_KEY');
		expect(stderr).toContain('https://staging.fit.example.com/api/auth/callback/google');
		expectNoSecrets(stdout + stderr);
	});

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
		const stagingOnly = ['SYNC_FRESH_START'];
		const appVars = Object.keys(variables).filter((name) => !testOnly.includes(name));
		const productionVars = appVars.filter((name) => !stagingOnly.includes(name));
		const backupScript = await readFile(join(root, 'scripts/backup.sh'), 'utf8');
		const backupVars = backupScript.match(/^for name in (.+); do$/m)![1].split(' ');
		const example = await readFile(join(root, '.env.example'), 'utf8');
		const exampleVars = [...example.matchAll(/^(?:# )?([A-Z][A-Z0-9_]*)=/gm)].map((m) => m[1]);

		expect(keysSetOn('app1').sort()).toEqual(productionVars.sort());
		expect(keysSetOn('app2').sort()).toEqual(backupVars.sort());
		expect(keysSetOn('app3').sort()).toEqual(appVars.sort());
		expect(exampleVars.sort()).toEqual(
			[...new Set([...appVars, ...testOnly, ...backupVars])].sort()
		);
	});

	it('changes nothing when everything exists', async () => {
		await everythingExists(completeStagingEnv);

		await setup([], { GOOGLE_CLIENT_ID: '', GOOGLE_CLIENT_SECRET: '', ALLOWED_EMAIL: '' });

		const log = await calls();
		expect(log).not.toMatch(/^(POST|PUT) /m);
		expect(log).not.toMatch(/^gh (api .*--method|secret delete)/m);
		expect(log).toContain('gh secret set DOKPLOY_URL');
		expect(log).toContain(
			'gh secret set DOKPLOY_STAGING_APPLICATION_ID --env dokploy --repo dkelsen/fitness-app <- app3'
		);
		expect(log).not.toContain('DOKPLOY_STAGING_API_KEY');
		expect(await calls()).not.toContain('age-keygen');
	});

	it('adds the staging-only settings to an existing staging app, and never to production', async () => {
		await everythingExists(
			'ORIGIN=x\nDATABASE_URL=x\nALLOWED_EMAIL=x\nGOOGLE_CLIENT_ID=x\nGOOGLE_CLIENT_SECRET=x\nBETTER_AUTH_SECRET=x'
		);

		await setup([], { GOOGLE_CLIENT_ID: '', GOOGLE_CLIENT_SECRET: '', ALLOWED_EMAIL: '' });

		const log = (await calls()).split('\n');
		const saved = log.filter((l) => l.includes('saveEnvironment'));
		expect(saved).toHaveLength(1);
		const { applicationId, env } = JSON.parse(saved[0].slice(saved[0].indexOf('{'))) as {
			applicationId: string;
			env: string;
		};
		expect(applicationId).toBe('app3');
		expect(env.split('\n')).toEqual(expect.arrayContaining(['SYNC_FRESH_START=1']));
		expect(env.split('\n').filter((v) => v.startsWith('SYNC_CHECK='))).toEqual([]);
		expect(log).toContainEqual(
			expect.stringMatching(/application\.deploy \{"applicationId":"app3"\}/)
		);
		expect(log.filter((l) => l.includes('"app1"') && /^(POST|PUT) /.test(l))).toEqual([]);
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

	it('switches an existing staging app to the branch staging with auto-deploy, and only that app', async () => {
		await everythingExists(completeStagingEnv, { branch: 'my-feature', autoDeploy: false });

		await setup();

		const posts = (await calls()).split('\n').filter((l) => l.startsWith('POST https://dokploy'));
		expect(posts).toEqual([
			expect.stringMatching(/saveGithubProvider \{"applicationId":"app3",.*"branch":"staging"/),
			expect.stringMatching(/application\.update \{"applicationId":"app3","autoDeploy":true\}/),
			expect.stringMatching(/application\.deploy \{"applicationId":"app3"\}/)
		]);
	});

	it.each([{ triggerType: 'tag' }, { watchPaths: ['src/**'] }])(
		'makes every push to staging deploy when the staging app has %j',
		async (setting) => {
			await everythingExists(completeStagingEnv, setting);

			await setup();

			expect(await calls()).toMatch(
				/saveGithubProvider \{"applicationId":"app3",[^\n]*"triggerType":"push",[^\n]*"watchPaths":\[\]/
			);
		}
	);

	it('makes the branch staging from the head of main before the staging app uses it', async () => {
		await everythingExists(completeStagingEnv, { branch: 'my-feature', autoDeploy: false });
		await github({ ...githubIsSetUp, refs: [{ ref: 'refs/heads/staging-old' }] });

		await setup();

		const log = (await calls()).split('\n');
		const created = log.findIndex((l) => l.includes('git/refs '));
		expect(log[created]).toContain('-f ref=refs/heads/staging -f sha=main-head-sha');
		expect(created).toBeLessThan(log.findIndex((l) => l.includes('saveGithubProvider')));
	});

	it('lets only the branch main use the GitHub environment before it sets the secrets there', async () => {
		await emptyServers();

		await setup();

		const { environment, policies } = await githubState();
		expect(environment?.deployment_branch_policy).toEqual(selectedBranches);
		expect(policies).toEqual([{ id: 9, name: 'main', type: 'branch' }]);
		const log = (await calls()).split('\n');
		const set = log.filter((l) => l.startsWith('gh secret set'));
		expect(set.map((l) => l.split(' ')[3])).toEqual(deploySecrets);
		for (const call of set) expect(call).toContain(' --env dokploy ');
		expect(log.findLastIndex((l) => l.includes('deployment-branch-policies'))).toBeLessThan(
			log.indexOf(set[0])
		);
		expect(log).toContain(
			'gh variable set STAGING_URL --repo dkelsen/fitness-app --body https://staging.fit.example.com <- '
		);
	});

	it('closes an environment that is open to other branches', async () => {
		await everythingExists(completeStagingEnv);
		await github({
			...githubIsSetUp,
			environment: { name: 'dokploy', deployment_branch_policy: null },
			policies: [
				{ id: 2, name: '*', type: 'branch' },
				{ id: 3, name: 'main', type: 'tag' }
			]
		});

		await setup();

		const { environment, policies } = await githubState();
		expect(environment?.deployment_branch_policy).toEqual(selectedBranches);
		expect(policies).toEqual([{ id: 9, name: 'main', type: 'branch' }]);
	});

	it.each([
		'GET environments[?]*',
		'PUT environments/dokploy',
		'GET */deployment-branch-policies*',
		'POST */deployment-branch-policies',
		'DELETE */deployment-branch-policies/2',
		'GET environments/dokploy'
	])('sets and deletes no secret when the GitHub call %s fails', async (call) => {
		await everythingExists(completeStagingEnv);
		await github({
			...githubIsSetUp,
			environment: null,
			policies: [{ id: 2, name: '*', type: 'branch' }],
			secrets: [{ name: 'DOKPLOY_API_KEY' }]
		});
		await respond('gh_broken', call);

		await expect(setup()).rejects.toThrow('HTTP 500');

		expect(await calls()).not.toContain('gh secret');
	});

	it.each([
		['PUT environments/dokploy', 'is open to all branches'],
		[
			'DELETE environments/dokploy/deployment-branch-policies/2',
			'is not limited to the branch main'
		],
		['POST environments/dokploy/deployment-branch-policies', 'is not limited to the branch main']
	])('sets no secret when the GitHub call %s has no effect', async (call, message) => {
		await everythingExists(completeStagingEnv);
		await github({
			...githubIsSetUp,
			environment: null,
			policies: [{ id: 2, name: '*', type: 'branch' }]
		});
		await respond('gh_ignored', call);

		await expect(setup()).rejects.toThrow(message);

		expect(await calls()).not.toContain('gh secret');
	});

	it('deletes only the old repository secrets of the deploy jobs, after it sets the new ones', async () => {
		await everythingExists(completeStagingEnv);
		await github({
			...githubIsSetUp,
			secrets: [{ name: 'DOKPLOY_API_KEY' }, { name: 'DOKPLOY_URL' }, { name: 'OTHER' }]
		});

		const { stderr } = await setup();

		const secretCalls = (await calls()).split('\n').filter((l) => l.startsWith('gh secret'));
		expect(secretCalls.slice(4)).toEqual([
			'gh secret delete DOKPLOY_URL --repo dkelsen/fitness-app <- ',
			'gh secret delete DOKPLOY_API_KEY --repo dkelsen/fitness-app <- '
		]);
		expect(stderr).toContain('Any pushed branch could read the old secrets');
	});
});
