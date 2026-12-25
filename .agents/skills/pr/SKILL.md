---
name: pr
description: "Use when writing a PR body."
metadata:
  credits:
    skill: show-me
    author: Dex Horthy
    organisation: Humanlayer
    url: "https://github.com/humanlayer/skills/blob/main/plugins/show-me/skills/show-me/SKILL.md"
---

Use this template for writing the PR body:

```markdown
## Summary

<C4 diff, when the structure changed>

<diagram, diff-sketch, or tree>

## Evidence

- **Before:** <screenshot/output/failing test run>
  **After:** <screenshot/output/passing test run>

## Merge Danger

**Door:** <one-way or two-way>

<optional: description>

**Blast Radius:** <one-word description>

<optional: potential ramifications of merge>
```

## Sections

Skip all preambles and keep prose brief. Use the user's domain language from `GLOSSARY.md`.

### Summary

**C4 diff:** when the PR adds, removes or changes a component, or a relation between components, the Summary contains a C4 diff diagram. Make it with [c4-diff.md](c4-diff.md). For any other PR, leave it out and don't mention it.

For the rest, pick the smallest view that makes the key point clear:

- Logic or an algorithm: pseudocode.
- Runtime control flow: a call tree.
- UI structure: a component tree, with the state and module boundaries that matter.
- File responsibility or a broad refactor: a shallow file tree, with a short comment for each folder.
- Data flow or messages over time: a Mermaid `sequenceDiagram`.
- Code that is mostly new, or a shape the reader will copy: the whole block.

When the surrounding shape already exists, show any of these as a `diff`:

```diff
 submitForm
   createSession
     persistPrompt
+    expandSkillMention
     launchAgent
-  navigateToSession
+  openSession
```

#### Guidance

Place each visual next to the short text it supports. Keep only the calls, files, props, states, and boundaries the reviewer needs to understand the change. One or two visuals are usually enough.

### Evidence

Concrete evidence that the change works. Show a before and after.

Screenshots are S-tier. A visual change (a `.svelte` or `.css` file, or anything else the user sees) needs before and after screenshots:

- **Before:** the screen on `origin/main` (or the base branch); run it from a temporary worktree. **After:** the same screen on the branch. Use the same steps, on the project's target screen (`docs/agents/ui-review.md`, if it exists).
- Take them with a Playwright script in `test-results/`, as `design-review` does. A design-review screenshot of the same screen can be the after screenshot.
- Attach them with `--attach './path.png#alt text'` on `gh pr create`, `gh pr edit` or `gh pr comment`. In a `--body-file`, put `![alt](./path.png)` where the image goes, with the path relative to the body file; gh uploads the file and rewrites the reference to its URL. An attachment with no reference is appended to the body.
- Make each screenshot small enough that the reviewer sees all of them without scrolling. After the upload, put before and after side by side in a table, each as `<img src="<uploaded URL>" width="250" alt="...">`, and update the body with `gh pr edit --body-file`. Markdown `![]()` shows a phone screenshot at full width, which is too tall.
- Keep screenshots out of git.

Execution-based evidence is A-tier. Test results, console output. Show the exact test that now fails and passes, using pseudocode.

### Merge Danger

Describe whether it's a one-way or two-way door. You can walk back through two-way doors, but not one-way doors. A PR that is cheap to roll back is lower risk. Changes that involve destructive actions or hard-to-reverse decisions are one-way doors.

The blast radius is the potential impact or scope of the changes introduced by this PR. Consider all possibilities. Examples are layout shift, breakages for consumers, mobile responsiveness, etc.
