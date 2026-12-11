import { execFile } from 'node:child_process';
import { chmod, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

// Runs the restore script (scripts/restore.sh) with fake `ssh`, `docker`, `rclone`
// and `age` first on PATH. The fake `ssh` runs the remote command here, where the
// fake `docker` plays the database container. Nothing touches the network.

const root = resolve(import.meta.dirname, '..');
const run = promisify(execFile);

let dir: string;
let bin: string;

const env = {
	R2_ACCOUNT_ID: 'acct123',
	R2_ACCESS_KEY_ID: 'key-id',
	R2_SECRET_ACCESS_KEY: 'key-secret',
	R2_BUCKET: 'fitally-backups'
};

async function fake(name: string, script: string) {
	const path = join(bin, name);
	await writeFile(path, `#!/bin/bash\n${script}\n`);
	await chmod(path, 0o755);
}

beforeEach(async () => {
	dir = await mkdtemp(join(tmpdir(), 'fitally-restore-'));
	bin = join(dir, 'bin');
	await run('mkdir', ['-p', bin]);
	await writeFile(join(dir, 'tables'), '0');
	await writeFile(join(dir, 'key'), 'AGE-SECRET-KEY-TEST');
	await fake('ssh', `echo "ssh $1" >> "${dir}/calls"; shift; bash -c "$*"`);
	await fake(
		'docker',
		`echo "docker $*" >> "${dir}/calls"
case "$*" in
  "ps "*) echo fitally-db-restore.1.abc ;;
  *"-tAc"*) cat "${dir}/tables" ;;
  *"pg_restore --list"*) cat > /dev/null; echo "; list" ;;
  *"pg_restore "*) cat > "${dir}/restored" ;;
  *"psql"*) echo " public | users | table | fitally" ;;
esac`
	);
	await fake(
		'rclone',
		`echo "rclone $* ($RCLONE_S3_ENDPOINT)" >> "${dir}/calls"
case "$1" in
  lsf) printf '%s\\n' fitally-2026-12-01T03-00-00Z.dump.age fitally-2026-12-03T03-00-00Z.dump.age fitally-2026-12-02T03-00-00Z.dump.age ;;
  copyto) echo "ENCRYPTED $2" > "$3" ;;
esac`
	);
	await fake(
		'age',
		// Usage in the script: age --decrypt --identity <key> --output <file> <input>
		`echo "age $*" >> "${dir}/calls"
{ echo "DECRYPTED WITH $(cat "$3")"; cat "$6"; } > "$5"`
	);
});

afterEach(async () => {
	await rm(dir, { recursive: true, force: true });
});

function restore(args: string[] = []) {
	return run(
		'bash',
		[join(root, 'scripts/restore.sh'), '--ssh', 'server', '--key', join(dir, 'key'), ...args],
		{ env: { PATH: `${bin}:/usr/bin:/bin`, HOME: dir, TMPDIR: dir, ...env } }
	);
}

async function calls() {
	return readFile(join(dir, 'calls'), 'utf8').catch(() => '');
}

describe('restore script', () => {
	it('loads the newest backup, decrypted, into the empty database', async () => {
		await restore();

		expect(await readFile(join(dir, 'restored'), 'utf8')).toBe(
			'DECRYPTED WITH AGE-SECRET-KEY-TEST\n' +
				'ENCRYPTED :s3:fitally-backups/postgres/fitally-2026-12-03T03-00-00Z.dump.age\n'
		);
		const log = await calls();
		expect(log).toContain('https://acct123.eu.r2.cloudflarestorage.com');
		expect(log).toContain(
			'docker exec -i fitally-db-restore.1.abc pg_restore --no-owner --no-acl --exit-on-error -U fitally -d fitally'
		);
		// The R2 secret goes in the environment of rclone, never in its arguments.
		expect(log).not.toContain('key-secret');
	});

	it('refuses a database that has tables and loads nothing', async () => {
		await writeFile(join(dir, 'tables'), '3');

		await expect(restore()).rejects.toThrow(/not empty \(it has 3 tables\)/);
		const log = await calls();
		expect(log).not.toContain('pg_restore');
		expect(log).not.toContain('rclone');
	});

	it('deletes the decrypted dump when it finishes', async () => {
		await restore(['--backup', 'fitally-2026-12-01T03-00-00Z.dump.age']);

		const { stdout } = await run('find', [dir, '-name', '*.dump']);
		expect(stdout).toBe('');
		expect(await calls()).toContain('postgres/fitally-2026-12-01T03-00-00Z.dump.age');
	});

	it('calls nothing in a dry run', async () => {
		const { stderr } = await restore(['--dry-run']);

		expect(stderr).toContain('would load the dump');
		expect(await calls()).toBe('');
	});
});
