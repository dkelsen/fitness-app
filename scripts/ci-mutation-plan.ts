import { existsSync, globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export type Part = { part: number; files: string };

const tokens =
	/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`[^`]*`|[!=]==?|&&|\|\||\?\?|\?\.|<=|>=|=>|[<>!{[]|\+\+|--|\b(?:true|false)\b|\.[a-zA-Z]+\(/g;

export function weigh(source: string): number {
	return source.match(tokens)?.length || 1;
}

export function plan(weights: Record<string, number>, count: number, previous: Part[] = []) {
	const parts = Array.from({ length: count }, (_, i) => ({
		part: i + 1,
		weight: 0,
		files: [] as string[]
	}));
	const left = new Set(Object.keys(weights));
	const put = (index: number, file: string) => {
		const part = parts[index];
		if (!part || !left.delete(file)) return;
		part.files.push(file);
		part.weight += weights[file] ?? 0;
	};
	for (const { part, files } of previous) {
		for (const file of files.split(',')) put(part - 1, file);
	}
	const heaviestFirst = [...left].sort(
		(a, b) => (weights[b] ?? 0) - (weights[a] ?? 0) || a.localeCompare(b)
	);
	for (const file of heaviestFirst) {
		const lightest = Math.min(...parts.map(({ weight }) => weight));
		put(
			parts.findIndex(({ weight }) => weight === lightest),
			file
		);
	}
	return parts
		.filter(({ files }) => files.length > 0)
		.map(({ part, files }): Part => ({ part, files: files.join(',') }));
}

function main() {
	const [count, path] = process.argv.slice(2);
	if (!count || !path) throw new Error('Give the number of parts and the path of the plan.');
	const { mutate } = JSON.parse(readFileSync('stryker.config.json', 'utf8')) as {
		mutate: string[];
	};
	const files = globSync(
		mutate.filter((glob) => !glob.startsWith('!')),
		{ exclude: mutate.filter((glob) => glob.startsWith('!')).map((glob) => glob.slice(1)) }
	);
	const weights = Object.fromEntries(
		files.map((file) => [file, weigh(readFileSync(file, 'utf8'))])
	);
	const previous = existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as Part[]) : [];
	const json = JSON.stringify(plan(weights, Number(count), previous));
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, json);
	console.log(json);
}

if (import.meta.filename === resolve(process.argv[1] ?? '')) main();
