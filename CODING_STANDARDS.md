# Coding standards

The reviewer checks a diff against these rules. Tooling (Prettier, ESLint, `svelte-check`) enforces the rest.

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
