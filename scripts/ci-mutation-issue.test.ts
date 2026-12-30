import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { sandbox, type Sandbox } from './test-sandbox';

const script = resolve(import.meta.dirname, 'ci-mutation-issue.sh');
const run = promisify(execFile);
const title = 'Weekly mutation testing needs attention';

let box: Sandbox;

async function issue(outcome: string) {
	const env = { PATH: `${box.bin}:${process.env.PATH}`, GITHUB_REPOSITORY: 'the-owner/repo' };
	await run('bash', [script, outcome, join(box.responses, 'body')], { env });
	return (await box.calls()).slice(1);
}

beforeEach(async () => {
	box = await sandbox('fitally-mutation-issue-');
	await box.respond('body', 'Score: 80.00%\n');
	await box.respond('issues', []);
	await box.fake(
		'gh',
		`echo "$*" >>"${box.dir}/calls"
case "$*" in
api*) cat "${box.responses}/issues" ;;
*--body-file\\ -) cat >"${box.dir}/comment" ;;
esac`
	);
});

afterEach(async () => {
	await box.remove();
});

describe('ci-mutation-issue.sh', () => {
	it('opens an issue when the result is bad and none is open', async () => {
		await box.respond('issues', [
			{ number: 3, title: 'Another issue' },
			{ number: 4, title, pull_request: {} }
		]);

		expect(await issue('failure')).toEqual([
			`issue create --repo the-owner/repo --title ${title} --body-file ${box.responses}/body`
		]);
	});

	it('looks only at open issues that the workflow made', async () => {
		await issue('failure');

		const list = (await box.calls())[0];
		expect(list).toContain('state=open');
		expect(list).toContain('creator=github-actions%5Bbot%5D');
	});

	it('updates the open issue when the result is bad again, also from a later page', async () => {
		await box.respond(
			'issues',
			JSON.stringify([{ number: 3, title: 'Another issue' }]) +
				JSON.stringify([{ number: 5, title }])
		);

		expect(await issue('failure')).toEqual([
			`issue edit 5 --repo the-owner/repo --body-file ${box.responses}/body`
		]);
	});

	it('says that the result is fine on the open issue and closes it', async () => {
		await box.respond('issues', [{ number: 5, title }]);

		expect(await issue('success')).toEqual([
			'issue comment 5 --repo the-owner/repo --body-file -',
			'issue close 5 --repo the-owner/repo'
		]);
		expect(await readFile(join(box.dir, 'comment'), 'utf8')).toBe(
			'The newest run is fine.\n\nScore: 80.00%\n'
		);
	});

	it('does nothing when the result is fine and no issue is open', async () => {
		expect(await issue('success')).toEqual([]);
	});
});
