# Coding standards

The reviewer checks a diff against these rules. Tooling (Prettier, ESLint, `svelte-check`) enforces the rest.

## Placeholders

A placeholder is a value that stands in for data the app does not have yet, such as a count of `0` before Programs exist. Mark each one with a comment that names the Glossary term it waits for:

```ts
// PLACEHOLDER(Program): shows 0 until Programs exist.
```

- A new placeholder without this comment is a hard finding.
- When the spec builds a Glossary term, search for its placeholders (`grep -rn "PLACEHOLDER(<term>)" src`). Each one that the diff leaves in place is a hard finding.
