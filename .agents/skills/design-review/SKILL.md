---
name: design-review
description: Review UI before the Owner sees it. Three fresh subagents play it on a phone-sized screen and report what fails. Use each time you build or change a UI prototype, and before you hand over any other visible UI change.
---

# Design review

Three fresh subagents play the UI on a phone-sized screen and report only what this change gets wrong. An implementer fixes it.

The Stop hook `scripts/design-review-check.sh` blocks the main agent when this session changed a `.svelte` or `.css` file and the branch's UI differs from the UI last marked on that branch. `scripts/design-review-check.sh --mark` marks the current UI.

**No visible effect:** when the change alters nothing that the Owner can see or do, such as a rename or a type fix, run the mark command, say in the handover why no review was needed, and stop here.

## Steps

1. **Scope.** Start the dev server (`pnpm dev`) if it is not running. Write down:
   - the URL of each page to review, including pages that use a changed token, global style or shared component, and for a prototype each `?variant=` key,
   - what the UI is for: the design question of a prototype, or the issue of a change,
   - the diff, `git diff $(git merge-base origin/main HEAD)`, and the untracked files, `git ls-files --others --exclude-standard :/`,
   - the `material-behaviour` pattern file for each element that the change adds or alters (a sheet: `bottom-sheet.md`; a delete: `delete-and-undo.md`). Add `touch-targets-and-accessibility.md`, and add `back-navigation.md` or `motion-and-transitions.md` when the change affects Back or motion.

2. **Review.** Start three fresh general-purpose subagents in one message, one for each [area](#area-briefs): Rules, Consistency and Native feel. Give each one the scope, the [shared brief](#shared-brief) and the brief of its area, in full. Give them no opinion about the UI. Send back a Fail that has no evidence. Drop a Fail that names no changed or deleted line, or new element, as its cause.

3. **Fix.** Give the Fails to an implementer subagent. It fixes each one by following the rule it cites. List these for the Owner instead of fixing them:
   - a Fail where the rule seems wrong for this UI; leave the rule as it is,
   - a Native feel Fail with no clear fix.

4. **Check the fixes.** This second round is the last. Start one fresh reviewer with the scope, the shared brief, the Fails that were fixed and the diff of the fixes. It checks only those Fails and what the fixes changed. Fix what it finds, or list it for the Owner. Skip this step when nothing was fixed.

5. **Mark.** When every Fail is fixed or listed for the Owner, run `scripts/design-review-check.sh --mark`.

6. **Hand over.** Give the Owner the URLs and each Fail that is left, with the reason, or say that none is left. Name each fix made after the last check.

7. **Learn from the Owner's feedback.** For each item of feedback, find why the review missed it:
   - A written rule covers it: add a check to the brief of that area.
   - No rule covers it: propose a rule. Put a behaviour rule in a `material-behaviour` pattern file, with its M3 source (`refresh.md`). Put a look rule or an **App rule** in `DESIGN.md`.

   Show the Owner the exact text, and commit it only after they approve it (`git-workflow`). The step is done when each feedback item has a fix plus a check or a rule, or the Owner calls it a one-off.

## Shared brief

> You review UI of FitAlly, a prototype or a change. FitAlly is a PWA that must feel like a native Android app. It follows Material 3 (M3) behaviour and has its own look. You own one area of the review.
>
> **Play** the UI. Write a Playwright script in `test-results/design-review/<your area>/` (the folder is not in git) that imports `chromium` from `@playwright/test`, and run it with `node`. Use the phone from `playwright.config.ts`: 412 × 915, touch on. Take a screenshot of each state and look at it. On each page and in each variant, for what the change touches:
>
> - Use each control: tap, tap twice quickly, and also long-press, swipe and drag where the element takes them.
> - Go Back (`page.goBack()`) from each layer: menu, sheet, dialog, search, sub-page.
> - Type in each field, and check what the on-screen keyboard covers.
> - Scroll until the top app bar changes.
> - Reach each data state you can: empty, one item, many items, a very long name, Archived, loading, and offline (`context.setOffline(true)`).
>
> **Scope.** A Fail counts only when this change causes it: the diff adds the mistake, makes it worse, or breaks something that worked. Leave out a mistake already on `main`, even on the same screen or in a component the change touches elsewhere. When unsure, check `git show origin/main:<file>`. A new prototype is all new: judge all of it. `DESIGN.md` wins over M3: what follows `DESIGN.md` is not a Fail.
>
> **Report** only Fails, worst first, each seen in the running app or read in the code:
>
> | Fail | Rule, page or Android behaviour it breaks | Changed or deleted line, or new element, that causes it | Evidence: screen, steps, screenshot path | Fix, in one line |
> | ---- | ----------------------------------------- | ------------------------------------ | ---------------------------------------- | ---------------- |
>
> Then write one line, "Checked:", with the rule files or pages you checked, and one line with each state you could not reach. Change no repo file outside `test-results/`.

## Area briefs

### Rules

> **Read** `DESIGN.md`, `.agents/skills/material-behaviour/SKILL.md` and the pattern files in the scope. Check the UI that the change adds, modifies or could have broken against each rule in them: look, words and behaviour.

### Consistency

> **Read** `GLOSSARY.md` and the Components section of `DESIGN.md`, and list `src/lib/components/`. Compare each new or modified action with the same action on existing pages: the component, the place, the words, the Undo and the Back. A mistake in the existing page is not a Fail. Also check one word for one thing, and `GLOSSARY.md` terms with a capital letter.

### Native feel

> **Read** `DESIGN.md`. Find each thing in the UI that the change adds, modifies or could have broken that breaks no written rule, but that a native Android app with M3 would not do: a jump, a dead end, a control that does nothing, a delay with no feedback, a gesture that does not work, a layout that fights the thumb. Leave out what the web platform cannot do.
