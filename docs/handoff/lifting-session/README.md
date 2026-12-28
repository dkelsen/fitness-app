# Handoff: logging a Lifting Session

The final design of the prototype for [Prototype: Lifting Session logging flow](https://github.com/dkelsen/fitness-app/issues/14). The Owner approved it. Use it to write and build [Slice 4: running a Cycle and logging Lifting Sessions](https://github.com/dkelsen/fitness-app/issues/15).

This page wins over the older comments on the ticket. The code on this branch is a throwaway: take the behaviour and the look from it, not the code.

Three things are only in the screenshots, not in the clickable prototype: the logged Sets on a Done day (06, 08, 15), and the arrow and empty page of a Workout Day without Exercises (04, 09).

## Home

- No visible title. The Program name is a small `muted` line at the top.
- Below it: the Cycle Weeks to choose from, then one card for each Workout Day of that week. Home opens on the current week.
- Right side of a card, centred in one column: "Done", "Skipped", Start, Resume or an arrow. No check mark. Start is only on the next Workout Day: `line` fill, `accent` text. A Skipped card has only an outline.
- A tap on the rest of the card opens the Workout Day.
- While a Lifting Session is in progress, its card shows Resume, and the other main pages show a bar with Resume.
- Without a Cycle: "No Cycle running" and "Start a Cycle". With no Program that can start, Home offers "New Program".
- A Workout Day without Exercises has the arrow, not Start. It opens to "No Exercises yet" and can be skipped.

| Home             | In progress             | No Cycle                  | Workout Day without Exercises      |
| ---------------- | ----------------------- | ------------------------- | ---------------------------------- |
| ![](01-home.png) | ![](02-home-resume.png) | ![](03-home-no-cycle.png) | ![](04-home-empty-workout-day.png) |

## Workout Day

- Not done yet, or Skipped: the plan, "3 × 6–8 · Program note". A tap on a cut-off Program note shows all of it, read-only.
- Done: the logged Sets in boxes, "80 × 8", without the plan. A Set that was not logged shows "–". The boxes are not buttons.
- A Done or Skipped day keeps a copy and never changes when the Program changes.
- ⋮ has "Skip this Workout Day" or "Redo this Workout Day". Redo starts from the Workout Day as it is now.
- A Superset is one card with the title "Superset".

| Next                         | Done                         | Skipped                         | Redo                         | Without Exercises             |
| ---------------------------- | ---------------------------- | ------------------------------- | ---------------------------- | ----------------------------- |
| ![](05-workout-day-next.png) | ![](06-workout-day-done.png) | ![](07-workout-day-skipped.png) | ![](08-workout-day-redo.png) | ![](09-workout-day-empty.png) |

## Programs and starting a Cycle

- "Start a Cycle" is first in the ⋮ menu of a Program on the Programs page. The Program page doesn't have it. A Program without Exercises doesn't have it either, and is not in the start form.
- The start form asks for the Program and the number of Cycle Weeks (10 at first, 52 at most). Back keeps what was typed.
- While a Cycle runs: "End your current Cycle?". The old Cycle ends only when the new one starts.
- During a Lifting Session: "Finish Push first".

| Programs                  | Program             | Start a Cycle             | End your current Cycle?       | Finish first             | Finish first, on Redo         |
| ------------------------- | ------------------- | ------------------------- | ----------------------------- | ------------------------ | ----------------------------- |
| ![](10-programs-menu.png) | ![](11-program.png) | ![](12-start-a-cycle.png) | ![](13-end-current-cycle.png) | ![](14-finish-first.png) | ![](15-finish-first-redo.png) |

## Logging

- One card for each Exercise, with one box for each Set. The line under the name shows the range only: "6–8 reps" or "30–45 s".
- Box not logged: last time's numbers in `muted`, or "–" if the Exercise was never done. Box logged: grey fill, bold numbers. No "kg" in a box, "BW" for bodyweight.
- Last time's numbers come from the same range first, then from the latest Sets.
- A Superset is one card with the link icon on a divider between the Exercises.
- A tap on a box opens a sheet: Weight, Reps (or seconds), Log. Set 1 starts with last time's weight, later Sets with the weight of the Set before. Reps start empty. Half reps are allowed; seconds are whole. No negative weight.
- Errors stay on one line and the sheet doesn't jump.
- Logged Sets can be corrected or cleared until Finish.
- No current-Set highlight, no sideways scroll at 320px, phone keyboard only.

| New                     | Half way                 | Log a Set             | Error                       |
| ----------------------- | ------------------------ | --------------------- | --------------------------- |
| ![](16-logging-new.png) | ![](18-logging-half.png) | ![](20-log-a-set.png) | ![](21-log-a-set-error.png) |

## Finish and leave

- Finish shows only when at least one Set is logged. Before that, Back leaves and no Lifting Session is saved. A note is kept.
- Back never asks. Start becomes Resume.
- Finish with Sets missing asks "Finish with N Sets missing?". Finish is `danger`, Keep logging is `accent`. No summary page.

| No Set logged                 | After the first Set        | Sets missing                    |
| ----------------------------- | -------------------------- | ------------------------------- |
| ![](17-logging-no-finish.png) | ![](19-logging-finish.png) | ![](29-finish-sets-missing.png) |

## Notes

- "Every session" is the Exercise Note, "This session" the Lifting Session Note. The UI calls the Prescription Note "Program note"; it is edited in the Program only.
- The note button shows only when the Exercise has a note. "Add note" in the ⋮ menu adds the first one.
- Last session's note is one cut-off line on the card.

| Add note             | Notes             | Edit                  |
| -------------------- | ----------------- | --------------------- |
| ![](22-add-note.png) | ![](23-notes.png) | ![](24-note-edit.png) |

## Swap

- "Swap Exercise" is always in the ⋮ menu, as often as you like, also after all Sets are logged.
- The dialog asks "This Lifting Session only" (selected) or "Update the Workout Day". Updating changes only what comes next, never Done or Skipped days, and starts with an empty Program note.
- The new Exercise starts with empty Sets. Logged Sets stay with the old Exercise, for History and "last time". Undo or swapping back brings them back.
- A Swap before the first Set is kept when you leave.
- A Swap between reps and seconds, for this Lifting Session only, starts with 8–12 reps or 30–45 s.

| Pick                  | Ask                  | Done                  | Update the Workout Day  |
| --------------------- | -------------------- | --------------------- | ----------------------- |
| ![](25-swap-pick.png) | ![](26-swap-ask.png) | ![](27-swap-done.png) | ![](28-swap-update.png) |

## Rules for the whole app

Put these in `DESIGN.md` in the real build.

- **Titles:** Home, Programs, Exercises, History and Settings show no title. Screen readers still get the `h1`. Pages opened from them keep theirs.
- **`accent`** marks what you can do, what is selected or on now, the name of a section, and a linked Superset (link icon). Never letters, counts, "Next" or logged Sets.
- **Dialog colours:** `danger` for an action that loses or ends something, such as Discard, ending a Cycle, or finishing with Sets missing. `accent` for the normal next step.
- Icon buttons beside each other keep 48px tap areas.
- A selected filter chip has an `accent` check mark.

| History             | Settings             |
| ------------------- | -------------------- |
| ![](30-history.png) | ![](31-settings.png) |

## Do this in the real build

- Home → "New Program" → Back must return to Home. The prototype lands on Programs.
- In the start form, the "Program" label is 2px too far to the right.
- `GLOSSARY.md` still says Prescription Note, and `list-pages.component.steps.ts` still expects `accent` counts.
- Decide whether 0.5 reps is valid. The prototype accepts it.
- Test on a real phone: the keyboard over the Log sheet, and the grey numbers at arm's length.
- Not designed here: Free Lifting Sessions, and the History page.
