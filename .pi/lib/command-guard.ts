const OWNER_MERGES =
	'Blocked by .pi/extensions/guard.ts: Only the owner merges a PR. Report that the PR is ready instead.';
const NO_PUSH_TO_MAIN =
	'Blocked by .pi/extensions/guard.ts: Never push to main. Push your feature branch, without "main" in its name, and open a PR.';

const GH_VALUE_FLAGS = new Set(['-R', '--repo', '--hostname']);
const GIT_VALUE_FLAGS = new Set([
	'-C',
	'-c',
	'--git-dir',
	'--work-tree',
	'--namespace',
	'--config-env',
	'--super-prefix'
]);
const SHELLS = new Set(['bash', 'sh', 'zsh', 'dash', 'ksh', 'eval']);

type Segment = string[];

function parseSegments(text: string): Segment[] {
	const segments: Segment[] = [];
	let position = 0;

	function substitution(): string {
		const start = position;
		parseUntil(')');
		return text.slice(start, position - 1);
	}

	function backticks(end: number): string {
		const inner = text.slice(position + 1, end).replaceAll('\\`', '`');
		segments.push(...parseSegments(inner));
		position = end + 1;
		return inner;
	}

	function closing(quote: string): number {
		for (let i = position + 1; i < text.length; i++) {
			if (text[i] === '\\' && quote !== "'") i++;
			else if (text[i] === quote) return i;
		}
		return -1;
	}

	function doubleQuoted(): string {
		let value = '';
		position++;
		while (position < text.length && text[position] !== '"') {
			const char = text[position];
			if (char === '\\') {
				value += text[position + 1] ?? '';
				position += 2;
			} else if (text.startsWith('$(', position)) {
				position += 2;
				value += substitution();
			} else if (char === '`' && closing('`') !== -1) {
				value += backticks(closing('`'));
			} else {
				value += char;
				position++;
			}
		}
		position++;
		return value;
	}

	function parseUntil(end: string | undefined) {
		let words: Segment = [];
		let word: string | undefined;

		const endWord = () => {
			if (word !== undefined) words.push(word);
			word = undefined;
		};
		const endSegment = () => {
			endWord();
			if (words.length > 0) segments.push(words);
			words = [];
		};

		while (position < text.length) {
			const char = text[position];
			const redirect = /^(?:&>+|[<>]+[&|]?)/.exec(text.slice(position, position + 4))?.[0];
			if (char === end) {
				position++;
				endSegment();
				return;
			}
			if (redirect) {
				endWord();
				position += redirect.length;
				if (text[position] === '(') {
					position++;
					word = substitution();
				}
			} else if (/[;|&\n()]/.test(char)) {
				endSegment();
				position++;
			} else if (/\s/.test(char)) {
				endWord();
				position++;
			} else if (char === '\\') {
				word = (word ?? '') + (text[position + 1] ?? '');
				position += 2;
			} else if (text.startsWith('$(', position)) {
				position += 2;
				word = (word ?? '') + substitution();
			} else if (char === '$' && /["']/.test(text[position + 1] ?? '')) {
				position++;
			} else if (char === '`' && closing('`') !== -1) {
				word = (word ?? '') + backticks(closing('`'));
			} else if (char === "'" && closing("'") !== -1) {
				const close = closing("'");
				word = (word ?? '') + text.slice(position + 1, close);
				position = close + 1;
			} else if (char === '"' && closing('"') !== -1) {
				word = (word ?? '') + doubleQuoted();
			} else {
				word = (word ?? '') + char;
				position++;
			}
		}
		position++;
		endSegment();
	}

	parseUntil(undefined);
	return segments;
}

function fromSubcommand(words: Segment, valueFlags: Set<string>): Segment {
	let index = 0;
	while (words[index]?.startsWith('-')) index += valueFlags.has(words[index]) ? 2 : 1;
	return words.slice(index);
}

function ghReason(args: Segment): string | undefined {
	const [group, ...rest] = fromSubcommand(args, GH_VALUE_FLAGS);
	if (group === 'pr' && fromSubcommand(rest, GH_VALUE_FLAGS)[0] === 'merge') return OWNER_MERGES;
	if (group === 'api' && rest.join(' ').includes('/merge')) return OWNER_MERGES;
}

function gitReason(args: Segment): string | undefined {
	const [command, ...rest] = fromSubcommand(args, GIT_VALUE_FLAGS);
	if (command === 'push' && rest.join(' ').includes('main')) return NO_PUSH_TO_MAIN;
}

function segmentReason(words: Segment): string | undefined {
	const names = words.map((word) => word.slice(word.lastIndexOf('/') + 1));
	for (const [index, name] of names.entries()) {
		const args = words.slice(index + 1);
		const reason = name === 'gh' ? ghReason(args) : name === 'git' ? gitReason(args) : undefined;
		if (reason) return reason;
	}
	if (names.some((name) => SHELLS.has(name))) {
		for (const word of words) {
			const reason = /\s/.test(word) ? blockReason(word) : undefined;
			if (reason) return reason;
		}
	}
}

export function blockReason(command: string): string | undefined {
	const text = command.replaceAll(/\\\r?\n/g, '');
	for (const part of new Set([text, ...text.split('\n')])) {
		for (const words of parseSegments(part)) {
			const reason = segmentReason(words);
			if (reason) return reason;
		}
	}
}

export function commandsIn(input: unknown): string[] {
	if (typeof input !== 'object' || input === null) return [];
	return Object.entries(input).flatMap(([key, value]: [string, unknown]) =>
		typeof value === 'string'
			? key === 'command' || key === 'gate'
				? [value]
				: []
			: commandsIn(value)
	);
}
