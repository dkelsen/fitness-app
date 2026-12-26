# UI review

- **Run the app:** `pnpm dev`.
- **Mark the review as done:** `scripts/design-review-check.sh --mark`. As a stop check, it blocks the main agent when this session changed a `.svelte` or `.css` file and the branch's UI differs from the UI last marked on that branch.
- **Behaviour rules:** the pattern files of the `material-behaviour` skill, one for each kind of element (a sheet: `bottom-sheet.md`; a delete: `delete-and-undo.md`). Always add `touch-targets-and-accessibility.md`. Add `back-navigation.md` or `motion-and-transitions.md` when the change affects Back or motion.
- **A new rule:** a behaviour rule goes in a `material-behaviour` pattern file, with its M3 source (`refresh.md`). A look rule or an **App rule** goes in `DESIGN.md`.

## For reviewers

> FitAlly is a PWA that must feel like a native Android app. It follows Material 3 (M3) behaviour and has its own look. `DESIGN.md` wins over M3. The behaviour rules are `.agents/skills/material-behaviour/SKILL.md` and the pattern files in the scope. Shared components are in `src/lib/components/`. The target screen is the phone in `playwright.config.ts`: 412 × 915, touch on. Reach the Archived state too.
