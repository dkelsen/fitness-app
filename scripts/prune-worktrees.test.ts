import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, realpath, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { sandbox, type Sandbox } from './test-sandbox';

const script = resolve(import.meta.dirname, 'prune-worktrees.sh');
const run = promisify(execFile);
const LOST = 'no PR with all its commits merged more than 24 hours ago';

let box: Sandbox;
let repo: string;
let origin: string;
let realGit: string;
let realJq: string;

async function git(cwd: string, ...args: string[]) {
	const { stdout } = await run('git', args, { cwd });
	return stdout.trim();
}

function pathOf(branch: string) {
	return join(repo, '.worktrees', branch);
}

async function commit(path: string, file: string) {
	await writeFile(join(path, file), 'work\n');
	await git(path, 'add', '.');
	await git(path, 'commit', '--quiet', '-m', `add ${file}`);
}

async function worktree(branch: string, path = pathOf(branch)) {
	await git(repo, 'worktree', 'add', '--quiet', '-b', branch, path, 'origin/main');
	await commit(path, 'work.txt');
	await git(path, 'push', '--quiet', '-u', 'origin', branch);
	return path;
}

interface Pr {
	state?: 'OPEN' | 'MERGED' | 'CLOSED';
	hours?: number;
	fork?: boolean;
}

async function prs(branch: string, ...list: Pr[]) {
	const headRefOid = await git(repo, 'rev-parse', branch);
	const json = list.map(({ state = 'MERGED', hours = 48, fork = false }) => ({
		state,
		headRefOid,
		isCrossRepository: fork,
		closedAt:
			state === 'OPEN'
				? null
				: new Date(Date.now() - hours * 3_600_000).toISOString().replace(/\.\d+Z$/, 'Z')
	}));
	await box.respond(branch, JSON.stringify(json));
}

async function merged(branch: string, path?: string) {
	const made = await worktree(branch, path);
	await prs(branch, {});
	return made;
}

async function ignoring(branch: string, ...folders: string[]) {
	const path = await worktree(branch);
	await mkdir(join(path, '.pi'));
	await writeFile(join(path, '.gitignore'), `${folders.join('\n')}\n`);
	await commit(path, '.pi/settings.json');
	await git(path, 'push', '--quiet', 'origin', branch);
	await prs(branch, {});
	return path;
}

async function prune({ args = [] as string[], cwd = repo } = {}) {
	const { stdout } = await run('bash', [script, ...args], {
		cwd,
		env: { PATH: `${box.bin}:/usr/sbin:/usr/bin:/bin`, HOME: box.dir }
	});
	return stdout;
}

async function expectKept(branch: string, reason: string) {
	const path = pathOf(branch);
	expect(await prune()).toContain(`kept ${path} (${branch}): ${reason}\n`);
	expect(existsSync(path)).toBe(true);
	expect(await git(repo, 'branch', '--list', branch)).toContain(branch);
}

beforeAll(async () => {
	realGit = (await run('bash', ['-c', 'command -v git'])).stdout.trim();
	realJq = (await run('bash', ['-c', 'command -v jq'])).stdout.trim();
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
	await writeFile(join(repo, '.gitignore'), '.worktrees/\nnode_modules/\n.env\n');
	await git(repo, 'add', '.');
	await git(repo, 'commit', '--quiet', '-m', 'base');
	await git(repo, 'push', '--quiet', 'origin', 'main');
	await box.fake(
		'gh',
		`while [ $# -gt 0 ]; do
case "$1" in --head) branch=$2 ;; --jq) filter=$2 ;; esac
shift
done
file="${box.responses}/$branch"
[ -f "$file" ] || file=/dev/stdin
[ "$(cat "$file" 2>/dev/null)" = fail ] && exit 1
"${realJq}" -r "$filter" "$file" <<<'[]'`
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

describe('prune-worktrees.sh removes', () => {
	it('a worktree with a merged PR and its local branch, but not the remote branch', async () => {
		const path = await merged('done', join(repo, '.worktrees', 'with a space'));
		await mkdir(join(path, 'node_modules'));
		await writeFile(join(path, 'node_modules', 'index.js'), '\n');

		expect(await prune()).toBe(`removed ${path} (done): PR merged\n`);

		expect(existsSync(path)).toBe(false);
		expect(await git(repo, 'branch', '--list', 'done')).toBe('');
		expect(await git(origin, 'branch', '--list', 'done')).toContain('done');
	});

	it('a worktree where Pi installed its packages', async () => {
		const path = await ignoring('pi', '/.pi/npm/', '/.pi/git/');
		for (const folder of ['npm', 'git']) {
			await mkdir(join(path, '.pi', folder));
			await writeFile(join(path, '.pi', folder, 'index.js'), '\n');
		}

		expect(await prune()).toBe(`removed ${path} (pi): PR merged\n`);

		expect(existsSync(path)).toBe(false);
	});

	it('nothing in a dry run', async () => {
		const path = await merged('done');

		expect(await prune({ args: ['--dry-run'] })).toBe(`would remove ${path} (done): PR merged\n`);

		expect(existsSync(path)).toBe(true);
		expect(await git(repo, 'branch', '--list', 'done')).toContain('done');
	});

	it('the record of a worktree whose folder is gone, but not its branch', async () => {
		const path = await merged('gone');
		await rm(path, { recursive: true });

		await prune();

		expect(await git(repo, 'worktree', 'list')).not.toContain('gone');
		expect(await git(repo, 'branch', '--list', 'gone')).toContain('gone');
	});
});

describe('prune-worktrees.sh keeps', () => {
	it('the main checkout and the current worktree', async () => {
		const path = await merged('here');
		await prs('main', {});

		expect(await prune({ cwd: path })).toBe(`kept ${path} (here): current worktree\n`);

		expect(existsSync(path)).toBe(true);
		expect(existsSync(repo)).toBe(true);
	});

	it('a locked worktree', async () => {
		await git(repo, 'worktree', 'lock', await merged('locked'));

		await expectKept('locked', 'locked');
	});

	it('a worktree with no branch', async () => {
		const path = pathOf('detached');
		await git(repo, 'worktree', 'add', '--quiet', '--detach', path, 'origin/main');

		expect(await prune()).toContain(`kept ${path} (): no branch`);
		expect(existsSync(path)).toBe(true);
	});

	it.each([
		['a changed file', 'work.txt', ' M work.txt'],
		['an untracked file', 'notes.txt', '?? notes.txt'],
		['an ignored file that is not build output', '.env', '!! .env']
	])('a worktree with %s', async (_, file, shown) => {
		await writeFile(join(await merged('dirty'), file), 'draft\n');

		await expectKept('dirty', `has files that would be lost: ${shown}`);
	});

	it.each(['.pi/local/', 'npm/', 'git/', 'app/.pi/npm/'])(
		'a worktree with files in the ignored folder %s',
		async (folder) => {
			const path = await ignoring('dirty', `/${folder}`);
			await mkdir(join(path, folder), { recursive: true });
			await writeFile(join(path, folder, 'notes.txt'), 'draft\n');

			expect(await prune()).toMatch(/kept .* \(dirty\): has files that would be lost: !! /);
			expect(existsSync(path)).toBe(true);
		}
	);

	it.each<[string, string, Pr[]]>([
		['an open PR next to an older merged one', 'PR is open', [{}, { state: 'OPEN' }]],
		['no PR', LOST, []],
		['a PR closed without a merge', LOST, [{ state: 'CLOSED' }]],
		['a PR merged less than 24 hours ago', LOST, [{ hours: 1 }]],
		['only a PR from a fork with the same branch name', LOST, [{ fork: true }]]
	])('a worktree with %s', async (_, reason, list) => {
		await worktree('work');
		await prs('work', ...list);

		await expectKept('work', reason);
	});

	it('a worktree with a commit made after its PR merged', async () => {
		await commit(await merged('more'), 'more.txt');

		await expectKept('more', LOST);
	});

	it('a worktree that a running process works in, also through a symlink', async () => {
		const base = await realpath(box.dir);
		const path = await merged('live', join(base, 'trees', 'live'));
		const near = await merged('near');
		await rename(join(base, 'trees'), join(base, 'moved'));
		await symlink(join(base, 'moved'), join(base, 'trees'));
		await box.respond('lsof', `p1\nfcwd\nn${base}/moved/live/src\np2\nfcwd\nn${near}x\n`);

		const output = await prune();

		expect(output).toContain(`kept ${path} (live): a running process works in it`);
		expect(output).toContain(`removed ${near} (near): PR merged`);
	});

	it.each([
		['lsof', 'lsof', 'fail', 'could not list running processes'],
		['gh', 'done', 'fail', 'could not read the PR from GitHub'],
		['git status', 'git-fail', 'status', 'git failed'],
		['git merge-base', 'git-fail', 'merge-base', LOST],
		['git worktree remove', 'git-fail', 'remove', 'git could not remove it']
	])('a worktree when %s fails', async (_, file, response, reason) => {
		await merged('done');
		await box.respond(file, response);

		await expectKept('done', reason);
	});

	it('a branch that got a new commit while its worktree was removed', async () => {
		const path = await merged('raced');
		await box.fake(
			'git',
			`"${realGit}" "$@" || exit
if [ "$1 $2" = "worktree remove" ]; then "${realGit}" update-ref refs/heads/raced origin/main; fi`
		);

		expect(await prune()).toBe(
			`removed ${path} (raced): PR merged, but the local branch is still there\n`
		);
		expect(await git(repo, 'branch', '--list', 'raced')).toContain('raced');
	});
});
