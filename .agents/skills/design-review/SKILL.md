---
name: design-review
description: Review UI before the Owner sees it. A fresh subagent plays it on a phone-sized screen and checks it against DESIGN.md and the material-behaviour rules. Use each time you build or change a UI prototype, and before you hand over any other UI change.
---

# Design review

A **design review** is a fresh subagent that plays the UI as the Owner will, on a phone-sized screen. It reports each place where the UI breaks a written rule or does not feel like a native Android app. It runs before the Owner sees the UI: always for a prototype, and for any other UI change. Then the Owner's feedback can be about the design question, not about slips that the rules already cover.

A fresh subagent reviews and the builder fixes. The builder sees what it meant to build; a fresh reviewer sees only what is on the screen.

## Steps

1. **Review.** Start the dev server (`pnpm dev`) if it is not running. Start a new general-purpose subagent. Give it:
   - the URL of each page to review, and for a prototype each `?variant=` key,
   - what the UI is for: the design question of a prototype, or the issue of a change,
   - the files that the work adds or changes,
   - the [reviewer brief](#reviewer-brief), in full.

   Give it no opinion about the UI. The step is done when the subagent returns its report.

2. **Fix.** Fix each **Rule** finding by following the rule it cites. Fix a **Feel** finding when the fix is clear. Keep the other Feel findings for the hand-over. If a rule seems wrong for this UI, keep the finding for the Owner and leave the rule as it is.

3. **Review again.** Do step 1 again with a new subagent. Stop when a review returns no Rule finding, or after 3 reviews.

4. **Hand over.** Give the Owner the URLs and a short list: the Feel findings that you kept, and each Rule finding that you did not fix, with the reason.

5. **Learn from the Owner's feedback.** For each item of feedback, find why the review missed it:
   - A written rule covers it, but the review missed it: add a check to the reviewer brief.
   - No rule covers it: propose a rule. Put a behaviour rule in a `material-behaviour` pattern file, with its M3 source (`refresh.md`). Put a look rule or an **App rule** in `DESIGN.md`.

   Show the Owner the exact text, and commit it only after they approve it (`git-workflow`). The step is done when each feedback item has a fix plus a check or a rule, or the Owner calls it a one-off.

## Reviewer brief

> You review UI of FitAlly, a prototype or a change. FitAlly is a PWA that must look and feel like a native Android app. It follows Material 3 (M3) behaviour and has its own look. You did not build it. Find each thing the Owner would otherwise have to point out.
>
> **Read** `DESIGN.md`, `GLOSSARY.md` and `.agents/skills/material-behaviour/SKILL.md`. Then read the pattern file for each element that the UI shows (a sheet: `bottom-sheet.md`; a delete: `delete-and-undo.md`), and always `touch-targets-and-accessibility.md`, `back-navigation.md` and `motion-and-transitions.md`. List `src/lib/components/`. Open one existing page near the new UI, to compare.
>
> **Play** the UI. Write a Playwright script in `test-results/design-review/` (the folder is not in git) that imports `chromium` from `@playwright/test`, and run it with `node`. Use the phone from `playwright.config.ts`: 412 × 915, touch on. Take a screenshot of each state and look at it. On each page and in each variant, do all of these:
>
> - Use each control: tap, and also long-press, swipe and drag where the element takes them.
> - Go Back (`page.goBack()`) from each layer: menu, sheet, dialog, search, sub-page.
> - Type in each field, and check what the on-screen keyboard covers.
> - Scroll until the top app bar changes.
> - Reach each data state you can: empty, one item, many items, a very long name, Archived, loading, and offline (`context.setOffline(true)`).
>
> **Check** each of these:
>
> - Look: colours only from tokens; one `accent` button on a screen; `danger` only for destructive actions; one title, the `TopAppBar` `h1`; spacing from the tokens and `--page-margin`; no shadows.
> - Components: each sheet, dialog, button, menu, row and field comes from `src/lib/components/`. No new style for one of them.
> - Behaviour: each element follows its pattern file, rule by rule.
> - Consistency: an action that the app has on other pages works the same here: same component, same place, same words, same Undo. One word for one thing, and `GLOSSARY.md` terms with a capital letter.
> - Native feel: Back closes the top layer first; each tap target is 48 px or more; nothing needs hover; the keyboard and the `NavBar` cover no field or action; motion uses the motion tokens; nothing jumps when data loads.
> - Content: no text tells the Owner how to use the UI; an empty state shows a title only; a dialog body states consequences only.
> - Dead ends: each control does something, or a prototype marks it as a stub.
>
> **Report** a table, worst finding first, one line per row:
>
> | #   | Kind | Where | What you saw | Rule | Fix |
> | --- | ---- | ----- | ------------ | ---- | --- |
>
> - Kind is **Rule** or **Feel**. A Rule finding breaks a written rule: cite the file and the rule number, or the `DESIGN.md` section. A Feel finding breaks no written rule, but a native Android app would not do it: name the Android behaviour that you compare it to.
> - Where: the variant, the screen, the steps to get there and the screenshot path.
>
> After the table, list each check that you did and that found nothing, and each state that you could not reach. Report only what you saw in the running app or read in the code. Change no repo file outside `test-results/`.
