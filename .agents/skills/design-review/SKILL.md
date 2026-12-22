---
name: design-review
description: Review UI before the Owner sees it. Fresh subagents play it on a phone-sized screen and give a verdict on each DESIGN.md and material-behaviour rule. Use each time you build or change a UI prototype, and before you hand over any other UI change.
---

# Design review

A **design review** is a set of fresh subagents that play the UI as the Owner will, on a phone-sized screen. Each reviewer owns one area and gives a verdict on each rule in it. The review runs before the Owner sees the UI: always for a prototype, and for any other UI change. Then the Owner's feedback can be about the design question, not about slips that the rules already cover.

Fresh subagents review and the implementer fixes. The implementer sees what it meant to build; a fresh reviewer sees only what is on the screen.

The Stop hook `scripts/design-review-check.sh` blocks the main agent once when this session changed the UI and the branch's UI differs from the last review that passed on that branch.

## Steps

1. **Scope.** Start the dev server (`pnpm dev`) if it is not running. Write down:
   - the URL of each page to review, and for a prototype each `?variant=` key,
   - what the UI is for: the design question of a prototype, or the issue of a change,
   - the files that the work adds or changes,
   - the diff: `git diff origin/main...HEAD`. The review judges only what it adds or changes.
   - the elements the UI shows, and the `material-behaviour` pattern file for each (a sheet: `bottom-sheet.md`; a delete: `delete-and-undo.md`). Always add `touch-targets-and-accessibility.md`, `back-navigation.md` and `motion-and-transitions.md`.

2. **Review.** Start one fresh general-purpose subagent for each area below, all in one message so they run in parallel. Give each one the scope from step 1, the [shared brief](#shared-brief) and the brief of its area, in full. Give them no opinion about the UI.

   | Area        | Rules                                                                                                 |
   | ----------- | ----------------------------------------------------------------------------------------------------- |
   | Look        | `DESIGN.md`: each rule in Colors, Typography, Layout, Shell, Elevation & Depth, Voice & Content, Components, Do's and Don'ts |
   | Behaviour   | One reviewer for each pattern file from step 1, or for a group of 2 or 3 short ones, plus `DESIGN.md` Interaction rules for the matching elements |
   | Consistency | The same action on existing pages                                                                     |
   | Native feel | No written rule: how Android apps with M3 behave                                                     |

3. **Check coverage.** For each rule reviewer, compare its table with the rules in its files. Each rule needs a row, and each Pass and Fail needs evidence. Send a reviewer with a missing row or a row without evidence back to finish its table. The step is done when every rule of every area has a verdict with evidence.

4. **Fix.** Give each Fail row, and each Native feel finding with a clear fix, to an implementer subagent. It fixes each Fail by following the rule it cites. If a rule seems wrong for this UI, keep the Fail for the Owner and leave the rule as it is. Fix only Fails that the change caused. Open no issue and make no fix for anything else. A Fail about a look or behaviour that is already on `main`, and that the issue does not ask to change, goes to the Owner as a question. The implementer does not change it.

5. **Review again.** Do steps 2 to 4 again with new subagents. From the second round on, start a reviewer again only for an area that had a Fail in the last round, or that the last fixes changed. Stop when every rule passes, or after 3 rounds.

6. **Mark.** When every rule passes, run `scripts/design-review-check.sh --mark`. This tells the Stop hook that the review of this UI passed on the current branch.

7. **Hand over.** Give the Owner the URLs and a short list: each Fail that is left, with the reason, and the Native feel findings that you kept.

8. **Learn from the Owner's feedback.** For each item of feedback, find why the review missed it:
   - A written rule covers it, but the review gave it Pass or no row: add a check to the brief of that area.
   - No rule covers it: propose a rule. Put a behaviour rule in a `material-behaviour` pattern file, with its M3 source (`refresh.md`). Put a look rule or an **App rule** in `DESIGN.md`.

   Show the Owner the exact text, and commit it only after they approve it (`git-workflow`). The step is done when each feedback item has a fix plus a check or a rule, or the Owner calls it a one-off.

## Shared brief

> You review UI of FitAlly, a prototype or a change. FitAlly is a PWA that must look and feel like a native Android app. It follows Material 3 (M3) behaviour and has its own look. You did not build it. You own one area of the review. Find each thing in your area that the Owner would otherwise have to point out.
>
> **Read** `DESIGN.md`, `GLOSSARY.md`, `.agents/skills/material-behaviour/SKILL.md` and the files of your area. List `src/lib/components/`.
>
> **Play** the UI. Write a Playwright script in `test-results/design-review/<your area>/` (the folder is not in git) that imports `chromium` from `@playwright/test`, and run it with `node`. Use the phone from `playwright.config.ts`: 412 × 915, touch on. Take a screenshot of each state and look at it. On each page and in each variant, do all of these:
>
> - Use each control: tap, and also long-press, swipe and drag where the element takes them.
> - Go Back (`page.goBack()`) from each layer: menu, sheet, dialog, search, sub-page.
> - Type in each field, and check what the on-screen keyboard covers.
> - Scroll until the top app bar changes.
> - Reach each data state you can: empty, one item, many items, a very long name, Archived, loading, and offline (`context.setOffline(true)`).
>
> **Scope.** Judge only what this change adds or changes, and how it fits the screen it is on. Leave out each thing the change did not touch, even if it breaks a rule. A `DESIGN.md` App rule replaces the M3 rule it names: follow the App rule and do not report it as a Fail.
>
> Report only what you saw in the running app or read in the code. Change no repo file outside `test-results/`. After your table, list each state that you could not reach.

## Area briefs

### Look and Behaviour

> **Report** one row for each rule in your files, in file order:
>
> | Rule | Verdict | Evidence | Fix |
> | ---- | ------- | -------- | --- |
>
> - Rule: the file and the rule number, or the `DESIGN.md` section and the rule's first words.
> - Verdict: **Pass**, **Fail** or **N/A**. N/A only when the UI has no element that the rule is about; say which element is missing.
> - Evidence: the variant, the screen, the steps to get there and the screenshot path.
> - Fix: for a Fail only, in one line.

### Consistency

> **Compare** each action in the UI with the same action on existing pages: the component, the place, the words, the Undo and the Back. Also check one word for one thing, and `GLOSSARY.md` terms with a capital letter.
>
> **Report** one row for each action, with the same columns as a rule table. In the Rule column, name the action and the existing page you compared it with.

### Native feel

> **Find** each thing that breaks no written rule, but that a native Android app with M3 would not do: a jump, a dead end, a control that does nothing, a delay with no feedback, a gesture that does not work, a layout that fights the thumb.
>
> **Report** one row for each finding, worst first:
>
> | #   | What you saw | Android behaviour you compare it to | Evidence | Fix |
> | --- | ------------ | ----------------------------------- | -------- | --- |
