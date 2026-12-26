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

interface Parsed {
	segments: Segment[];
	heredocBodies: string[];
	unsure: boolean;
}

function parse(text: string): Parsed {
	const segments: Segment[] = [];
	const heredocBodies: string[] = [];
	let unsure = false;
	let heredocs: { delimiter: string; tabs: boolean }[] = [];
	let position = 0;

	function skipHeredocs() {
		for (const { delimiter, tabs } of heredocs) {
			const start = position;
			let end = start;
			let found = false;
			while (!found && end < text.length) {
				const newline = text.indexOf('\n', end);
				const next = newline === -1 ? text.length : newline;
				const line = text.slice(end, next);
				found = (tabs ? line.replace(/^\t+/, '') : line) === delimiter;
				if (found) {
					heredocBodies.push(text.slice(start, end));
					position = next;
				}
				end = next + 1;
			}
			if (!found) unsure = true;
		}
		heredocs = [];
	}

	function substitution(): string {
		const start = position;
		parseUntil(')');
		return text.slice(start, position - 1);
	}

	function backticks(end: number): string {
		const inner = text.slice(position + 1, end).replaceAll('\\`', '`');
		const parsed = parse(inner);
		segments.push(...parsed.segments);
		heredocBodies.push(...parsed.heredocBodies);
		unsure ||= parsed.unsure;
		position = end + 1;
		return inner;
	}

	function closing(quote: string, escapes = quote !== "'"): number {
		for (let i = position + 1; i < text.length; i++) {
			if (text[i] === '\\' && escapes) i++;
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
			} else if (text.startsWith('$$', position)) {
				value += '$$';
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
		if (position >= text.length) unsure = true;
		position++;
		return value;
	}

	function parseUntil(end: string | undefined) {
		let words: Segment = [];
		let word: string | undefined;
		let braces = 0;

		const endWord = () => {
			if (word !== undefined) words.push(word);
			word = undefined;
		};
		const endSegment = () => {
			endWord();
			if (words.length > 0) segments.push(words);
			const hasUnmatchedBracket = words.includes('case');
			if (hasUnmatchedBracket) unsure = true;
			words = [];
		};

		while (position < text.length) {
			const char = text[position];
			const redirect =
				braces === 0 && /^(?:&>+|[<>]+[&|]?)/.exec(text.slice(position, position + 4))?.[0];
			if (char === end && braces === 0) {
				position++;
				endSegment();
				return;
			}
			if (redirect) {
				endWord();
				if (redirect === '<<') {
					const [, dash, delimiter] =
						/^<<(-?)[ \t]*((?:\\.|'[^']*'|"[^"]*"|[^\s;|&<>()'"\\])+)/.exec(text.slice(position)) ??
						[];
					if (delimiter === undefined) unsure = true;
					else heredocs.push({ delimiter: delimiter.replace(/['"\\]/g, ''), tabs: dash === '-' });
				}
				position += redirect.length;
				if (text[position] === '(') {
					position++;
					word = substitution();
				}
			} else if (char === '#' && word === undefined && braces === 0) {
				const newline = text.indexOf('\n', position);
				const next = newline === -1 ? text.length : newline;
				words.push(...text.slice(position, next).split(/\s+/));
				position = next;
			} else if (char === '(' && braces === 0) {
				position++;
				if (word === undefined) {
					endSegment();
					parseUntil(')');
				} else word += `(${substitution()})`;
			} else if (/[;|&\n)]/.test(char) && braces === 0) {
				if (char === ')') unsure = true;
				endSegment();
				position++;
				if (char === '\n') skipHeredocs();
			} else if (/\s/.test(char)) {
				endWord();
				position++;
			} else if (char === '\\') {
				word = (word ?? '') + (text[position + 1] ?? '');
				position += 2;
			} else if (text.startsWith('$$', position)) {
				word = (word ?? '') + '$$';
				position += 2;
			} else if (text.startsWith('${', position)) {
				word = (word ?? '') + '${';
				position += 2;
				braces++;
			} else if (text.startsWith('$(', position)) {
				position += 2;
				word = (word ?? '') + substitution();
			} else if (text.startsWith("$'", position)) {
				position++;
				const close = closing("'", true);
				if (close === -1) unsure = true;
				else {
					const inner = text.slice(position + 1, close);
					word =
						(word ?? '') +
						inner.replace(/\\([^])/g, (_, c: string) => (c === 'n' ? '\n' : c === 't' ? '\t' : c));
					position = close + 1;
				}
			} else if (char === '$' && text[position + 1] === '"') {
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
				if (/['"`]/.test(char)) unsure = true;
				if (char === '}' && braces > 0) braces--;
				word = (word ?? '') + char;
				position++;
			}
		}
		if (end !== undefined || braces > 0) unsure = true;
		position++;
		endSegment();
	}

	parseUntil(undefined);
	return { segments, heredocBodies, unsure };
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

function commandNames(words: Segment): string[] {
	return words.map((word) => word.slice(word.lastIndexOf('/') + 1));
}

function namesShell(words: Segment): boolean {
	return commandNames(words).some((name) => SHELLS.has(name));
}

function segmentReason(words: Segment): string | undefined {
	const names = commandNames(words);
	for (const [index, name] of names.entries()) {
		const args = words.slice(index + 1);
		const reason = name === 'gh' ? ghReason(args) : name === 'git' ? gitReason(args) : undefined;
		if (reason) return reason;
	}
	if (namesShell(words)) {
		for (const word of words) {
			const reason = /\s/.test(word) ? blockReason(word) : undefined;
			if (reason) return reason;
		}
	}
}

function hasInOrder(text: string, ...patterns: RegExp[]): boolean {
	let rest = text;
	return patterns.every((pattern) => {
		const match = pattern.exec(rest);
		if (match) rest = rest.slice(match.index + match[0].length);
		return match !== null;
	});
}

function reasonWithoutParsing(text: string): string | undefined {
	if (hasInOrder(text, /\bgh\b/, /\bpr\b/, /\bmerge\b/)) return OWNER_MERGES;
	if (hasInOrder(text, /\bgh\b/, /\bapi\b/, /\/merge/)) return OWNER_MERGES;
	if (hasInOrder(text, /\bgit\b/, /\bpush\b/, /main/)) return NO_PUSH_TO_MAIN;
}

function firstReason<T>(items: T[], check: (item: T) => string | undefined): string | undefined {
	for (const item of items) {
		const reason = check(item);
		if (reason) return reason;
	}
}

export function blockReason(command: string): string | undefined {
	const text = command.replaceAll(/\\\r?\n/g, '');
	const { segments, heredocBodies, unsure } = parse(text);
	const lines = (part: string) => (part.includes('\n') ? part.split('\n') : []);
	const quotedTextCanRun = unsure || segments.some(namesShell);
	return (
		firstReason(segments, segmentReason) ??
		(unsure ? reasonWithoutParsing(text) : undefined) ??
		(quotedTextCanRun ? firstReason(lines(text), blockReason) : undefined) ??
		firstReason(heredocBodies, (body) => firstReason(parse(body).segments, segmentReason)) ??
		firstReason(heredocBodies.flatMap(lines), blockReason)
	);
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
