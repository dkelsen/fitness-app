import { execFile } from 'node:child_process';
import { chmod, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

// Runs the nightly backup job (scripts/backup.sh) with fake `pg_dump`, `age` and
// `rclone` first on PATH. The fakes stand in for the database, the encryption and
// R2, so the test touches no network. The fake `age` marks its output with the
// recipient, and the fake `rclone` stores what it would upload in a folder.

const root = resolve(import.meta.dirname, '..');
const run = promisify(execFile);

let dir: string;
let bin: string;
let bucket: string;

const env = {
	DATABASE_URL: 'postgres://fitally:secret@fitally-db:5432/fitally',
	AGE_RECIPIENT: 'age1testrecipient',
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
	dir = await mkdtemp(join(tmpdir(), 'fitally-backup-'));
	bin = join(dir, 'bin');
	bucket = join(dir, 'bucket');
	await run('mkdir', ['-p', bin, bucket]);
	await fake('pg_dump', `echo "pg_dump $*" >> "${dir}/calls"; echo "DUMP OF $*"`);
	await fake(
		'age',
		// Usage in the job: age --encrypt --recipient <key> --output <file>
		`echo "age $*" >> "${dir}/calls"
out=""; rcpt=""
while [ $# -gt 0 ]; do case "$1" in
  --recipient) rcpt="$2"; shift 2;;
  --output) out="$2"; shift 2;;
  *) shift;;
esac; done
{ echo "ENCRYPTED FOR $rcpt"; cat; } > "$out"`
	);
	await fake(
		'rclone',
		`echo "rclone $*" >> "${dir}/calls"
src=""; dst=""
for a in "$@"; do case "$a" in -*) ;; copyto) ;; *) if [ -z "$src" ]; then src="$a"; else dst="$a"; fi;; esac; done
cp "$src" "${bucket}/$(echo "$dst" | tr '/:' '__')"`
	);
});

afterEach(async () => {
	await rm(dir, { recursive: true, force: true });
});

function backup(overrides: Record<string, string | undefined> = {}) {
	const merged: Record<string, string> = { PATH: `${bin}:/usr/bin:/bin`, HOME: dir, TMPDIR: dir };
	for (const [key, value] of Object.entries({ ...env, ...overrides })) {
		if (value !== undefined) merged[key] = value;
	}
	return run('bash', [join(root, 'scripts/backup.sh')], { env: merged });
}

async function calls() {
	return readFile(join(dir, 'calls'), 'utf8').catch(() => '');
}

describe('nightly backup job', () => {
	it('uploads the dump, encrypted for the public key, to the EU endpoint of the bucket', async () => {
		const { stdout } = await backup();

		const uploads = await readdir(bucket);
		expect(uploads).toHaveLength(1);
		expect(uploads[0]).toMatch(
			/^_s3_fitally-backups_postgres_fitally-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}Z\.dump\.age$/
		);
		const body = await readFile(join(bucket, uploads[0]), 'utf8');
		expect(body).toBe(
			'ENCRYPTED FOR age1testrecipient\n' +
				'DUMP OF --format=custom --no-owner --no-acl postgres://fitally:secret@fitally-db:5432/fitally\n'
		);
		expect(await calls()).toContain('--s3-endpoint=https://acct123.eu.r2.cloudflarestorage.com');
		expect(stdout).toMatch(/uploaded postgres\/fitally-.*\.dump\.age/);
	});

	it('fails and uploads nothing when the dump fails halfway', async () => {
		await fake('pg_dump', 'echo "PARTIAL"; echo "connection lost" >&2; exit 1');

		await expect(backup()).rejects.toThrow(/connection lost/);
		expect(await readdir(bucket)).toEqual([]);
	});

	it('names a missing setting and does nothing else', async () => {
		await expect(backup({ AGE_RECIPIENT: undefined })).rejects.toThrow(/AGE_RECIPIENT is not set/);
		expect(await calls()).toBe('');
	});

	it('refuses a private key, so the secret key never stays on the server', async () => {
		await expect(backup({ AGE_RECIPIENT: 'AGE-SECRET-KEY-1ABC' })).rejects.toThrow(
			/AGE_RECIPIENT must be the public key/
		);
		expect(await calls()).toBe('');
	});
});
