import { describe, expect, it } from 'vitest';
import { blockReason, commandsIn } from './command-guard.ts';

describe('blockReason', () => {
	it.each([
		'gh pr merge 12',
		'gh pr merge',
		'gh pr merge 12 --squash --auto',
		'gh   pr\tmerge 12',
		'gh pr --repo dkelsen/fitness-app merge 12',
		'gh -R dkelsen/fitness-app pr merge 12',
		'gh pr -R=dkelsen/fitness-app merge 12',
		'gh pr "merge" 12',
		"gh pr $'merge' 12",
		'gh pr \\\n  merge 12',
		'gh pr merge>merge.log 12',
		'/opt/homebrew/bin/gh pr merge 12',
		'cd app && gh pr merge 12',
		'true; gh pr merge 12',
		'false || gh pr merge 12',
		'echo 12 | xargs gh pr merge',
		'sleep 1 & gh pr merge 12',
		'gh pr view 12\ngh pr merge 12',
		'if true; then gh pr merge 12; fi',
		'(gh pr merge 12)',
		'{ gh pr merge 12; }',
		'GH_TOKEN=x gh pr merge 12',
		'env GH_TOKEN=x timeout 10 gh pr merge 12',
		'echo $(gh pr merge 12)',
		'echo "done: $(gh pr merge 12)"',
		'echo `gh pr merge 12`',
		'bash -c "cd app && gh pr merge 12"',
		"sh -c 'gh pr merge 12'",
		'eval "gh pr merge 12"',
		"cat <<'EOF'\ndon't\nEOF\ngh pr merge 12",
		"cat <<'EOF'\ndon't and won't\nEOF\ngh pr merge 12",
		"echo don't; gh pr merge 12"
	])('blocks the merge in %j', (command) => {
		expect(blockReason(command)).toContain('Only the owner merges');
	});

	it.each([
		'gh api repos/dkelsen/fitness-app/pulls/12/merge -X PUT',
		'gh api --method PUT "repos/dkelsen/fitness-app/pulls/12/merge"',
		'gh api -X PUT repos/dkelsen/fitness-app/pulls/12"/merge"',
		'gh api repos/dkelsen/fitness-app/merges -f base=x -f head=y',
		'gh --hostname github.com api repos/dkelsen/fitness-app/pulls/12/merge',
		'git status && gh  api repos/dkelsen/fitness-app/pulls/12/merge'
	])('blocks the merge through the API in %j', (command) => {
		expect(blockReason(command)).toContain('Only the owner merges');
	});

	it.each([
		'git push origin main',
		'git push -u origin HEAD:main --force',
		'git push origin HEAD:refs/heads/main',
		'git  push   origin "main"',
		'git push origin +main',
		'git push 2>&1 origin main',
		'git push &>push.log origin main',
		'git push origin $(echo x) main',
		'git push "$(git remote)" main',
		'git push origin fix/main-menu',
		'git -C /repo push origin main',
		'git -c user.name=x --git-dir /repo/.git push origin main',
		'git commit -m "fix: x" && git push origin main'
	])('blocks the push in %j', (command) => {
		expect(blockReason(command)).toContain('main');
	});

	it.each([
		'gh pr view 12 --json mergeStateStatus',
		'gh pr list --search "gh pr merge"',
		'gh pr create --draft --title "docs: say who can merge"',
		'gh api repos/dkelsen/fitness-app/pulls/12',
		'git push -u origin chore/116-pi-setup',
		'git push origin chore/116-pi-setup && git log main',
		'git push 2>&1 | grep main',
		'git -C ../main-copy push origin feat/1-x',
		'git fetch origin main',
		'git merge origin/main',
		'grep -rn "git push origin main" docs',
		'git commit -m "docs: explain gh pr merge"',
		''
	])('allows %j', (command) => {
		expect(blockReason(command)).toBeUndefined();
	});
});

describe('commandsIn', () => {
	it('finds the command of a shell tool', () => {
		expect(commandsIn({ command: 'ls', timeout: 5 })).toEqual(['ls']);
	});

	it('finds the commands that a subagent launch runs on the host', () => {
		expect(
			commandsIn({
				agent: 'implementer',
				task: 'never run gh pr merge',
				options: {
					gate: 'pnpm check',
					acceptance: { verify: [{ id: 'unit', command: 'pnpm test:unit' }] }
				},
				commands: [{ command: 'pnpm lint' }]
			})
		).toEqual(['pnpm check', 'pnpm test:unit', 'pnpm lint']);
	});

	it('finds nothing in an input without commands', () => {
		expect(commandsIn({ path: 'README.md' })).toEqual([]);
	});
});
