import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import {
	mkdir,
	readFile,
	realpath,
	rename,
	rm,
	symlink,
	utimes,
	writeFile
} from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { sandbox, type Sandbox } from './test-sandbox';

const script = resolve(import.meta.dirname, 'prune-worktrees.sh');
const run = promisify(execFile);

let box: Sandbox;
let repo: string;
let origin: string;
let realGit: string;

async function git(cwd: string, ...args: string[]) {
	const { stdout } = await run('git', args, { cwd });
	return stdout.trim();
}

function pathOf(branch: string) {
	return join(repo, '.claude', 'worktrees', branch.replaceAll('/', '-'));
}

async function worktree(
	branch: string,
	{ commit = true, push = true, path = pathOf(branch) } = {}
) {
	await git(repo, 'worktree', 'add', '--quiet', '-b', branch, path, 'origin/main');
	if (commit) {
		await writeFile(join(path, `${branch.replaceAll('/', '-')}.txt`), 'work\n');
		await git(path, 'add', '.');
		await git(path, 'commit', '--quiet', '-m', `work on ${branch}`);
	}
	if (push) await git(path, 'push', '--quiet', '-u', 'origin', branch);
	return path;
}

function hoursAgo(hours: number) {
	return new Date(Date.now() - hours * 3_600_000).toISOString().replace(/\.\d+Z$/, 'Z');
}

async function prLine(
	branch: string,
	state: 'OPEN' | 'MERGED' | 'CLOSED',
	{ head = '', owner = 'dkelsen', closedAt = state === 'OPEN' ? 'null' : hoursAgo(48) } = {}
) {
	const oid = head || (await git(repo, 'rev-parse', branch));
	return `${state} ${oid} ${owner} ${closedAt}\n`;
}

async function pr(...args: Parameters<typeof prLine>) {
	await box.respond(args[0].replaceAll('/', '_'), await prLine(...args));
}

async function prune(...args: string[]) {
	const { stdout } = await run('bash', [script, ...args], {
		cwd: repo,
		env: { PATH: `${box.bin}:/usr/bin:/bin`, HOME: box.dir }
	});
	return stdout;
}

function line(output: string, branch: string) {
	return output.split('\n').find((l) => l.includes(`(${branch})`));
}

beforeAll(async () => {
	realGit = (await run('bash', ['-c', 'command -v git'])).stdout.trim();
});

beforeEach(async () => {
	box = await sandbox('fitally-prune-worktrees-');
	const base = await realpath(box.dir);
	origin = join(base, 'origin.git');
	repo = join(base, 'repo');
	await run('git', ['init', '--quiet', '--bare', '--initial-branch=main', origin]);
	await run('git', ['clone', '--quiet', origin, repo]);
	await git(repo, 'config', 'user.email', 'test@example.com');
	await git(repo, 'config', 'user.name', 'Test');
	await writeFile(join(repo, '.gitignore'), '.claude/\nnode_modules/\n.env\n');
	await git(repo, 'add', '.');
	await git(repo, 'commit', '--quiet', '-m', 'base');
	await git(repo, 'push', '--quiet', 'origin', 'main');
	await box.fake(
		'gh',
		`if [ "$1" = repo ]; then echo dkelsen; exit 0; fi
while [ $# -gt 0 ]; do [ "$1" = --head ] && branch=$2; shift; done
echo "gh pr list $branch" >> "${box.dir}/calls"
file="${box.responses}/\${branch//\\//_}"
[ -f "$file" ] || exit 0
[ "$(cat "$file")" = fail ] && exit 1
cat "$file"`
	);
	await box.fake(
		'lsof',
		`file="${box.responses}/lsof"
[ -f "$file" ] || exit 0
[ "$(cat "$file")" = fail ] && exit 1
cat "$file"`
	);
	await box.fake(
		'git',
		`file="${box.responses}/git-fail"
if [ -f "$file" ] && [[ " $* " == *" $(cat "$file") "* ]]; then exit 128; fi
exec "${realGit}" "$@"`
	);
});

afterEach(async () => {
	await box.remove();
});

describe('prune-worktrees.sh --dry-run', () => {
	it('would remove a clean worktree whose PR is merged', async () => {
		await worktree('feat/done');
		await pr('feat/done', 'MERGED');

		const output = await prune('--dry-run');

		expect(line(output, 'feat/done')).toBe(
			`would remove ${pathOf('feat/done')} (feat/done): PR merged`
		);
	});

	it('would remove a clean worktree whose PR is closed and whose commits are pushed', async () => {
		await worktree('feat/dropped');
		await pr('feat/dropped', 'CLOSED');

		const output = await prune('--dry-run');

		expect(line(output, 'feat/dropped')).toBe(
			`would remove ${pathOf('feat/dropped')} (feat/dropped): PR closed`
		);
	});

	it('keeps a worktree with an open PR, even when an older PR for the branch is merged', async () => {
		await worktree('feat/busy');
		await box.respond(
			'feat_busy',
			(await prLine('feat/busy', 'MERGED')) + (await prLine('feat/busy', 'OPEN'))
		);

		const output = await prune('--dry-run');

		expect(line(output, 'feat/busy')).toBe(`kept ${pathOf('feat/busy')} (feat/busy): PR is open`);
	});

	it('keeps a worktree with no PR, even when its branch has no new commits', async () => {
		await worktree('feat/new', { commit: false, push: false });

		const output = await prune('--dry-run');

		expect(line(output, 'feat/new')).toBe(`kept ${pathOf('feat/new')} (feat/new): no PR`);
	});

	it('keeps a worktree with uncommitted changes', async () => {
		const path = await worktree('feat/dirty');
		await pr('feat/dirty', 'MERGED');
		await writeFile(join(path, 'feat-dirty.txt'), 'changed\n');

		const output = await prune('--dry-run');

		expect(line(output, 'feat/dirty')).toBe(
			`kept ${pathOf('feat/dirty')} (feat/dirty): uncommitted or untracked changes`
		);
	});

	it('keeps a worktree with untracked files', async () => {
		const path = await worktree('feat/untracked');
		await pr('feat/untracked', 'MERGED');
		await writeFile(join(path, 'notes.txt'), 'draft\n');

		const output = await prune('--dry-run');

		expect(line(output, 'feat/untracked')).toBe(
			`kept ${pathOf('feat/untracked')} (feat/untracked): uncommitted or untracked changes`
		);
	});

	it('keeps a worktree whose PR is closed but whose commits are only local', async () => {
		await worktree('feat/local', { push: false });
		await pr('feat/local', 'CLOSED');

		const output = await prune('--dry-run');

		expect(line(output, 'feat/local')).toBe(
			`kept ${pathOf('feat/local')} (feat/local): PR closed, but the branch has commits that are not on the remote`
		);
	});

	it('keeps a worktree whose branch has commits made after its merged PR', async () => {
		const path = await worktree('feat/more');
		await pr('feat/more', 'MERGED');
		await writeFile(join(path, 'more.txt'), 'more\n');
		await git(path, 'add', '.');
		await git(path, 'commit', '--quiet', '-m', 'more work');

		const output = await prune('--dry-run');

		expect(line(output, 'feat/more')).toBe(
			`kept ${pathOf('feat/more')} (feat/more): the branch has commits that are not in its PR`
		);
	});

	it('keeps a new worktree that reuses the name of a merged branch', async () => {
		await worktree('feat/again', { commit: false, push: false });
		await pr('feat/again', 'MERGED', { head: 'a'.repeat(40) });

		const output = await prune('--dry-run');

		expect(line(output, 'feat/again')).toBe(
			`kept ${pathOf('feat/again')} (feat/again): the branch has commits that are not in its PR`
		);
	});

	it('keeps a worktree when it cannot read the PR', async () => {
		await worktree('feat/offline');
		await box.respond('feat_offline', 'fail');

		const output = await prune('--dry-run');

		expect(line(output, 'feat/offline')).toBe(
			`kept ${pathOf('feat/offline')} (feat/offline): could not read the PR from GitHub`
		);
	});

	it('keeps a worktree with no branch', async () => {
		const path = join(repo, '.claude', 'worktrees', 'detached');
		await git(repo, 'worktree', 'add', '--quiet', '--detach', path, 'origin/main');

		const output = await prune('--dry-run');

		expect(output).toContain(`kept ${path}: no branch`);
	});

	it('keeps a locked worktree', async () => {
		const path = await worktree('feat/locked');
		await pr('feat/locked', 'MERGED');
		await git(repo, 'worktree', 'lock', path);

		const output = await prune('--dry-run');

		expect(line(output, 'feat/locked')).toBe(`kept ${path} (feat/locked): locked`);
	});

	it('keeps the main checkout and the current worktree, and asks GitHub about neither', async () => {
		const path = await worktree('feat/here');
		await pr('feat/here', 'MERGED');
		await pr('main', 'MERGED');

		const { stdout } = await run('bash', [script, '--dry-run'], {
			cwd: path,
			env: { PATH: `${box.bin}:/usr/bin:/bin:/usr/local/bin:/opt/homebrew/bin`, HOME: box.dir }
		});

		expect(stdout).toContain(`kept ${repo} (main): main checkout`);
		expect(line(stdout, 'feat/here')).toBe(`kept ${path} (feat/here): current worktree`);
		expect(await box.calls()).toEqual([]);
	});

	it('keeps a worktree with an ignored file that is not build output', async () => {
		const path = await worktree('feat/secret');
		await pr('feat/secret', 'MERGED');
		await writeFile(join(path, '.env'), 'TOKEN=x\n');

		const output = await prune('--dry-run');

		expect(line(output, 'feat/secret')).toBe(
			`kept ${path} (feat/secret): ignored file that is not build output: .env`
		);
	});

	it('would remove a worktree whose only ignored files are build output', async () => {
		const path = await worktree('feat/built');
		await pr('feat/built', 'MERGED');
		await mkdir(join(path, 'node_modules', 'pkg'), { recursive: true });
		await writeFile(join(path, 'node_modules', 'pkg', 'index.js'), '\n');

		const output = await prune('--dry-run');

		expect(line(output, 'feat/built')).toBe(`would remove ${path} (feat/built): PR merged`);
	});

	it('keeps a worktree that a running process works in, but not one whose name only starts the same', async () => {
		const busy = await worktree('feat/live');
		await pr('feat/live', 'MERGED');
		const near = await worktree('feat/live-not');
		await pr('feat/live-not', 'MERGED');
		await box.respond('lsof', `p123\nfcwd\nn${busy}/src\np456\nfcwd\nn${near}x\n`);

		const output = await prune('--dry-run');

		expect(line(output, 'feat/live')).toBe(
			`kept ${busy} (feat/live): a running process works in it`
		);
		expect(line(output, 'feat/live-not')).toBe(`would remove ${near} (feat/live-not): PR merged`);
	});

	it('keeps a busy worktree whose folder became a symlink after git made it', async () => {
		const base = await realpath(box.dir);
		const path = await worktree('feat/linked', { path: join(base, 'trees', 'feat-linked') });
		await pr('feat/linked', 'MERGED');
		await rename(join(base, 'trees'), join(base, 'moved'));
		await symlink(join(base, 'moved'), join(base, 'trees'));
		await box.respond('lsof', `p123\nfcwd\nn${join(base, 'moved', 'feat-linked')}/src\n`);

		const output = await prune('--dry-run');

		expect(line(output, 'feat/linked')).toBe(
			`kept ${path} (feat/linked): a running process works in it`
		);
	});

	it('keeps a worktree whose folder is gone after git lists it', async () => {
		const ghost = join(repo, '.claude', 'worktrees', 'feat-ghost');
		const tip = await git(repo, 'rev-parse', 'origin/main');
		await box.fake(
			'git',
			`if [ "$1 $2" = "worktree list" ]; then
"${realGit}" "$@"
printf 'worktree %s\\0HEAD %s\\0branch refs/heads/feat/ghost\\0\\0' "${ghost}" "${tip}"
exit 0
fi
exec "${realGit}" "$@"`
		);

		const output = await prune('--dry-run');

		expect(line(output, 'feat/ghost')).toBe(
			`kept ${ghost} (feat/ghost): could not resolve its path`
		);
	});

	it('keeps every worktree when it cannot list running processes', async () => {
		const path = await worktree('feat/done');
		await pr('feat/done', 'MERGED');
		await box.respond('lsof', 'fail');

		const output = await prune('--dry-run');

		expect(line(output, 'feat/done')).toBe(
			`kept ${path} (feat/done): could not list running processes`
		);
	});

	it('keeps a worktree when git status fails', async () => {
		const path = await worktree('feat/done');
		await pr('feat/done', 'MERGED');
		await box.respond('git-fail', 'status');

		const output = await prune('--dry-run');

		expect(line(output, 'feat/done')).toBe(`kept ${path} (feat/done): git failed`);
	});

	it('keeps a worktree with a closed PR when git cannot tell if its commits are pushed', async () => {
		const path = await worktree('feat/dropped');
		await pr('feat/dropped', 'CLOSED');
		await box.respond('git-fail', 'rev-list');

		const output = await prune('--dry-run');

		expect(line(output, 'feat/dropped')).toBe(`kept ${path} (feat/dropped): git failed`);
	});

	it('keeps every worktree when gh is missing', async () => {
		const path = await worktree('feat/done');
		await pr('feat/done', 'MERGED');
		await rm(join(box.bin, 'gh'));

		const output = await prune('--dry-run');

		expect(line(output, 'feat/done')).toBe(
			`kept ${path} (feat/done): could not read the PR from GitHub`
		);
	});

	it('would remove a worktree whose path has spaces', async () => {
		const path = join(repo, '.claude', 'worktrees', 'with a space');
		await worktree('feat/spaced', { path });
		await pr('feat/spaced', 'MERGED');

		const output = await prune('--dry-run');

		expect(line(output, 'feat/spaced')).toBe(`would remove ${path} (feat/spaced): PR merged`);
	});

	it('keeps a worktree whose PR merged less than 24 hours ago', async () => {
		const path = await worktree('feat/fresh');
		await pr('feat/fresh', 'MERGED', { closedAt: hoursAgo(1) });

		const output = await prune('--dry-run');

		expect(line(output, 'feat/fresh')).toBe(
			`kept ${path} (feat/fresh): PR closed less than 24 hours ago`
		);
	});

	it('ignores a PR from a fork with the same branch name', async () => {
		const path = await worktree('feat/forked');
		await pr('feat/forked', 'MERGED', { owner: 'someone-else' });

		const output = await prune('--dry-run');

		expect(line(output, 'feat/forked')).toBe(`kept ${path} (feat/forked): no PR`);
	});

	it('changes nothing', async () => {
		const path = await worktree('feat/done');
		await pr('feat/done', 'MERGED');

		await prune('--dry-run');

		expect(existsSync(path)).toBe(true);
		expect(await git(repo, 'branch', '--list', 'feat/done')).toContain('feat/done');
	});
});

describe('prune-worktrees.sh', () => {
	it('removes the worktree and its local branch, keeps the remote branch, and keeps the rest', async () => {
		const done = await worktree('feat/done');
		await pr('feat/done', 'MERGED');
		const busy = await worktree('feat/busy');
		await pr('feat/busy', 'OPEN');

		const output = await prune();

		expect(line(output, 'feat/done')).toBe(`removed ${done} (feat/done): PR merged`);
		expect(existsSync(done)).toBe(false);
		expect(await git(repo, 'branch', '--list', 'feat/done')).toBe('');
		expect(await git(origin, 'branch', '--list', 'feat/done')).toContain('feat/done');
		expect(existsSync(busy)).toBe(true);
		expect(await git(repo, 'worktree', 'list')).not.toContain('feat/done');
	});

	it('removes a worktree whose PR is closed and whose commits are pushed', async () => {
		const path = await worktree('feat/dropped');
		await pr('feat/dropped', 'CLOSED');

		const output = await prune();

		expect(line(output, 'feat/dropped')).toBe(`removed ${path} (feat/dropped): PR closed`);
		expect(existsSync(path)).toBe(false);
		expect(await git(repo, 'branch', '--list', 'feat/dropped')).toBe('');
		expect(await git(origin, 'branch', '--list', 'feat/dropped')).toContain('feat/dropped');
	});

	it('reports a branch that git cannot delete, and goes on to the next', async () => {
		const first = await worktree('feat/first');
		await pr('feat/first', 'MERGED');
		const second = await worktree('feat/second');
		await pr('feat/second', 'MERGED');
		await box.respond('git-fail', 'feat/first');

		const output = await prune();

		expect(line(output, 'feat/first')).toBe(
			`removed ${first} (feat/first): PR merged, but git could not delete the local branch`
		);
		expect(line(output, 'feat/second')).toBe(`removed ${second} (feat/second): PR merged`);
	});

	it('keeps a worktree that git cannot remove, and goes on to the next', async () => {
		const stuck = await worktree('feat/stuck');
		await pr('feat/stuck', 'MERGED');
		const other = join(repo, 'other');
		await git(repo, 'worktree', 'add', '--quiet', '-b', 'feat/other', other, 'origin/main');
		await git(other, 'push', '--quiet', '-u', 'origin', 'feat/other');
		await pr('feat/other', 'MERGED');
		await run('chmod', ['555', join(repo, '.claude', 'worktrees')]);

		const output = await prune().finally(() =>
			run('chmod', ['755', join(repo, '.claude', 'worktrees')])
		);

		expect(line(output, 'feat/stuck')).toBe(`kept ${stuck} (feat/stuck): git could not remove it`);
		expect(await git(repo, 'branch', '--list', 'feat/stuck')).toContain('feat/stuck');
		expect(line(output, 'feat/other')).toBe(`removed ${other} (feat/other): PR merged`);
	});

	it('clears a worktree whose directory is gone', async () => {
		const gone = await worktree('feat/gone');
		await run('rm', ['-rf', gone]);

		const output = await prune();

		expect(output).toContain(`removed ${gone} (feat/gone): directory is gone`);
		expect(await git(repo, 'worktree', 'list')).not.toContain('feat/gone');
	});
});

describe('prune-worktrees.sh lock', () => {
	function lock() {
		return join(repo, '.git', 'prune-worktrees.lock');
	}

	it('removes nothing and exits 0 while another run holds the lock', async () => {
		const path = await worktree('feat/done');
		await pr('feat/done', 'MERGED');
		await mkdir(lock());

		const output = await prune();

		expect(output).toBe('another prune run is going; skipped\n');
		expect(existsSync(path)).toBe(true);
		expect(existsSync(lock())).toBe(true);
	});

	it('clears a lock older than 1 hour and goes on', async () => {
		const path = await worktree('feat/done');
		await pr('feat/done', 'MERGED');
		await mkdir(lock());
		const old = new Date(Date.now() - 2 * 3_600_000);
		await utimes(lock(), old, old);

		const output = await prune();

		expect(line(output, 'feat/done')).toBe(`removed ${path} (feat/done): PR merged`);
		expect(existsSync(lock())).toBe(false);
	});

	it('keeps a lock that another run takes while it clears a stale one', async () => {
		const path = await worktree('feat/done');
		await pr('feat/done', 'MERGED');
		await mkdir(lock());
		await writeFile(join(lock(), 'pid'), '99999\n');
		await box.fake(
			'find',
			`if [ ! -f "${box.dir}/find-called" ]; then touch "${box.dir}/find-called"; echo "$1"; exit 0; fi
exec /usr/bin/find "$@"`
		);

		const output = await prune();

		expect(output).toBe('another prune run is going; skipped\n');
		expect(existsSync(path)).toBe(true);
		expect(await readFile(join(lock(), 'pid'), 'utf8')).toBe('99999\n');
	});

	it('keeps the lock of a newer run when it ends', async () => {
		await box.fake('lsof', `rm -rf "${lock()}"; mkdir "${lock()}"; echo 99999 > "${lock()}/pid"`);

		await prune();

		expect(await readFile(join(lock(), 'pid'), 'utf8')).toBe('99999\n');
	});

	it('lets go of the lock after a normal run', async () => {
		await prune();

		expect(existsSync(lock())).toBe(false);
	});

	it('lets go of the lock after a run that fails', async () => {
		await box.respond('git-fail', 'prune');

		await expect(prune()).rejects.toThrow();

		expect(existsSync(lock())).toBe(false);
	});
});
