import { appendFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export type MutationJson = {
	files: Record<
		string,
		{
			mutants: {
				status: string;
				mutatorName: string;
				location: { start: { line: number }; end?: { line: number } };
			}[];
		}
	>;
};

type Mutant = MutationJson['files'][string]['mutants'][number];

export type Report = { fail: boolean; summary: string; annotations: string[] };

const minimum = 10;

export type Shard = { files: string[]; json: MutationJson };

function parse(entry: string) {
	const match = /^(.*):(\d+)-(\d+)$/.exec(entry);
	if (!match) return { path: entry, inside: () => true };
	const [, path = entry, start, end] = match;
	const first = Number(start);
	const last = Number(end);
	return {
		path,
		inside: ({ location }: Mutant) =>
			location.start.line >= first && (location.end ?? location.start).line <= last
	};
}

export function merge(shards: Shard[]): MutationJson {
	const files: MutationJson['files'] = {};
	for (const shard of shards) {
		for (const entry of shard.files) {
			const { path, inside } = parse(entry);
			const result = shard.json.files[path];
			if (!result) continue;
			const tested = result.mutants.filter(inside);
			files[path] = { mutants: [...(files[path]?.mutants ?? []), ...tested] };
		}
	}
	return { files };
}

export function report(json: MutationJson, breakAt: number, entries?: string[]): Report {
	const mutated = entries && [...new Set(entries.map((entry) => parse(entry).path))];
	let detected = 0;
	let missed = 0;
	const rows: string[] = [];
	const annotations: string[] = [];
	for (const [file, { mutants }] of Object.entries(json.files)) {
		if (mutated && !mutated.includes(file)) continue;
		for (const mutant of mutants) {
			if (mutant.status === 'Killed' || mutant.status === 'Timeout') detected++;
			if (mutant.status !== 'Survived' && mutant.status !== 'NoCoverage') continue;
			missed++;
			const line = mutant.location.start.line;
			rows.push(`| \`${file}:${line}\` | ${mutant.mutatorName} | ${mutant.status} |`);
			const reason = mutant.status === 'NoCoverage' ? ' (no test covers it)' : '';
			annotations.push(
				`::warning file=${file},line=${line}::${mutant.mutatorName} survived${reason}`
			);
		}
	}
	const total = detected + missed;
	const score = total === 0 ? 100 : (detected / total) * 100;
	const fail = total >= minimum && score < breakAt;

	const lines = ['### Mutation testing (changed files)', ''];
	lines.push(`Score: ${score.toFixed(2)}% (${total} mutants)`, '');
	if (total < minimum) {
		lines.push(
			`Fewer than ${minimum} mutants: the score is not reliable, so this check only warns.`,
			''
		);
	} else if (fail) {
		lines.push(`The score is below the break value of ${breakAt}%.`, '');
	}
	const empty = (mutated ?? []).filter((file) => !json.files[file]?.mutants.length);
	if (empty.length > 0) {
		lines.push(`No mutants in: ${empty.map((file) => `\`${file}\``).join(', ')}`, '');
	}
	if (rows.length === 0) {
		lines.push('Surviving mutants: None');
	} else {
		lines.push('Surviving mutants:', '', '| Where | Mutator | Status |', '| --- | --- | --- |');
		lines.push(...rows);
	}
	return { fail, summary: `${lines.join('\n')}\n`, annotations };
}

function main() {
	const root = resolve(import.meta.dirname, '..');
	const mutated = process.argv[2]?.split(',').filter(Boolean);
	const pairs = process.argv.slice(3);
	const shards: Shard[] = [];
	for (let i = 0; i < pairs.length; i += 2) {
		shards.push({
			files: (pairs[i] ?? '').split(',').filter(Boolean),
			json: JSON.parse(readFileSync(pairs[i + 1] ?? '', 'utf8')) as MutationJson
		});
	}
	if (shards.length === 0) throw new Error('Give at least one pair of shard files and report.');
	const json = merge(shards);
	const config = JSON.parse(readFileSync(resolve(root, 'stryker.config.json'), 'utf8')) as {
		thresholds: { break: number };
	};
	const result = report(json, config.thresholds.break, mutated);
	for (const annotation of result.annotations) console.log(annotation);
	const summaryFile = process.env.GITHUB_STEP_SUMMARY;
	if (summaryFile) appendFileSync(summaryFile, result.summary);
	else console.log(result.summary);
	if (result.fail) process.exit(1);
}

if (import.meta.filename === resolve(process.argv[1] ?? '')) main();
