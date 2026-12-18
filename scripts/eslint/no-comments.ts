import type { AST, Rule } from 'eslint';

type Located = { range?: [number, number]; loc?: AST.SourceLocation | null };

const directives = [
	/^\s*eslint(-disable|-enable|-disable-next-line|-disable-line)?(\s|$)/,
	/^\s*(global|globals|exported)\s/,
	/^\s*@ts-(expect-error|ignore|nocheck|check)\b/,
	/^\/\s*<reference\s/,
	/^\s*svelte-ignore\s/,
	/^\s*prettier-ignore\b/,
	/^\s*Stryker\s+(disable|restore)\b/,
	/^\s*(c8|v8|istanbul)\s+ignore\b/,
	/^\s*[@#]__PURE__\s*$/,
	/^\s*PLACEHOLDER\(\w+\):/
];

export function isDirective(value: string): boolean {
	return directives.some((pattern) => pattern.test(value));
}

const rule: Rule.RuleModule = {
	meta: {
		type: 'suggestion',
		docs: {
			description:
				'Ban comments. Put the reason in a name, a test or an ADR. Tool directives are allowed.'
		},
		schema: [],
		messages: {
			comment:
				'Comments are banned. Make the code say it, or move a decision to docs/adr/. See CODING_STANDARDS.md, "Comments".'
		}
	},
	create(context) {
		const reported = new Set<string>();

		function check(node: Located, value: string) {
			if (!node.range || !node.loc) return;
			const key = node.range.join(':');
			if (reported.has(key) || isDirective(value)) return;
			reported.add(key);
			context.report({ loc: node.loc, messageId: 'comment' });
		}

		return {
			Program() {
				for (const comment of context.sourceCode.getAllComments()) {
					if (String(comment.type) === 'Shebang') continue;
					check(comment, comment.value);
				}
			},
			SvelteHTMLComment(node: Rule.Node) {
				check(node, (node as unknown as { value: string }).value);
			}
		};
	}
};

export default rule;
