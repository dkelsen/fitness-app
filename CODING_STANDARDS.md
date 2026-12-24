# Coding standards

The reviewer checks a diff against these rules. Tooling (Prettier, ESLint, `svelte-check`) enforces the rest.

## Comments

Do not write comments. A comment goes out of date, and it can excuse code that should be fixed. Instead:

- Make the code say it: a better name, a smaller function, a type.
- Put a rule that must hold into a test.
- Put a decision that is hard to reverse into an ADR in `docs/adr/` (read its README first). Put a coding rule into this file, a UI rule into `DESIGN.md`, and an ops step into `docs/`.
- Put work that is still to do into a GitHub issue.

Don't swallow an error with an empty `catch`. Turn an expected failure into a value the caller handles, such as `false` or `null`. ESLint's `no-empty` rule reports an empty `catch`.

Tool directives are allowed, because a tool reads them: `eslint-disable` (with a `--` reason), `@ts-expect-error`, `/// <reference>`, `svelte-ignore`, `prettier-ignore`, `Stryker disable`, `# shellcheck`, `# syntax=` and the `PLACEHOLDER(Term):` marker below.

Two checks enforce this in `pnpm lint`. Both are ratchets: old comments are allowed until someone deletes them, and the allowance only goes down.

| Files                                              | Check                                                             | Allowance                  | After you delete comments                 |
| -------------------------------------------------- | ----------------------------------------------------------------- | -------------------------- | ----------------------------------------- |
| `.ts`, `.js`, Svelte script and markup             | ESLint rule `local/no-comments` (`scripts/eslint/no-comments.ts`) | `eslint-suppressions.json` | `pnpm exec eslint . --prune-suppressions` |
| Shell, YAML, Dockerfiles, `.css`, Svelte `<style>` | `pnpm lint:comments` (`scripts/check-comments.ts`)                | `comments-baseline.json`   | `pnpm lint:comments --prune`              |

Both checks fail when a file has more comments than its allowance, and also when it has fewer, so that the allowance goes down. Never add to an allowance.

Today `.ts`, `.js` and Svelte files have no comments, so `eslint-suppressions.json` does not exist and ESLint allows no comment at all. The only allowance left is the `--help` text at the top of `scripts/setup.sh` and `scripts/restore.sh`, which the scripts print.

## Code

- A page reads and writes records only through the module of their record type, such as `src/lib/exercises/exercises.ts`. A page never writes the raw fields of a record itself.
- `src/params.ts` runs in Node at build time, so it imports only `.ts` files that have no imports of their own.
- Fix a problem in a dependency with its config or an upgrade, and open an issue upstream. Keep each package as published: `pnpm lint:repo` fails on a `patches/` file or pnpm `patchedDependencies`.
- In a GitHub workflow, pass PR input, such as the branch name, to a `run:` step through `env`. Never write `${{ }}` into the script text: the PR author controls that text.

## Changing the shape of synced data

The sync log keeps every change forever, and old app versions keep running for a while, so a change to the shape of synced data must work for old apps and old log entries ([ADR 0001](docs/adr/0001-local-first-sync.md)):

1. **Only add.** A new field or a new kind of record is always safe.
2. **Never rename a field, and never give a field a new meaning.** To change a field, add a new field and stop writing the old one.
3. **Keep reading old fields.** The app can stop writing a field, but it must still read it, or turn it into the new field when it reads the log. Never edit the log.

## Placeholders

A placeholder is a fixed value that the app shows until the real data exists. For example, the menu shows `0` next to Programs, because the app cannot store Programs yet.

Mark each placeholder with a comment that names the Glossary term it waits for:

```ts
// PLACEHOLDER(Program): shows 0 until Programs exist.
```

The reviewer checks two things:

- If the diff adds a placeholder without this comment, that is a hard finding.
- If the spec adds a Glossary term to the app (for example, Programs), search the code for its placeholders: `grep -rn "PLACEHOLDER(Program)" src`. Any placeholder that is still there after the diff is a hard finding, because the real data should replace it.

This happened in PR #63: the spec added Exercises, but the menu still showed the placeholder `0` for Exercises.

Delete this section when `grep -rn PLACEHOLDER src` finds nothing.
