# Exercise library details

The Exercise library (#51) has rules that the code alone does not explain. This ADR records them, so nobody "fixes" one by mistake. The sync rules for Exercises (deletes, "(2)" names, starting records) are in [ADR 0001](0001-local-first-sync.md); the look and the item actions are in `DESIGN.md`.

## Only the Exercise module writes an Exercise

The Exercise module, `src/lib/exercises/exercises.ts`, holds the Exercise record type and the commands and reads that pages use. Pages call this module. A page never writes the raw fields of an Exercise itself.

## Muscles and Muscle Groups are a fixed list in code

The Muscles and Muscle Groups are a fixed list in code, not records: `MUSCLE_KEYS` and `MUSCLE_GROUPS` in `src/lib/exercises/muscles.ts`. A record stores the key of a Muscle, not its name. We can change a display name later, but a key never changes.

## Starter Exercises: rules for the list, and its source

The starter Exercises come with the app. They are starting records, as ADR 0001 says: fixed ids, the same on every Device, never written to the log, and frozen once shipped. The list is `STARTER_EXERCISES` in `src/lib/exercises/starters.ts`. These rules apply to it:

- Never change or reuse an id, and never remove an entry, because Devices can already refer to it.
- The list is in order of the Muscle Group of each primary Muscle. Add a new entry at the end.

Source: [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (`dist/exercises.json`), released into the public domain under the Unlicense. We take only facts from it: the movements and the Muscles that they train. The names and Muscles are curated for FitAlly (#61, #62). We added by hand a few Exercises that free-exercise-db does not have.

## "Added by you" means "not a starter id"

`isStarterId` in `src/lib/exercises/browse.ts` is the one place that decides if an Exercise is a starter Exercise. Every Exercise whose id is not a starter id is "added by you". The "Added by you" page (`src/routes/exercises/added/`) uses it.

## Search is written by hand, with no library

The search of the Exercise module, `src/lib/exercises/search.ts`, is our own code. It uses no search library.

## Search on a list page shows matches from other pages too

`searchInList` in `src/lib/exercises/search.ts` searches every Exercise, also from a page that lists only some of them (such as a Muscle Group page, "Added by you" or Archived). The matches on the page come first, and the other matches still show. So the Owner does not add an Exercise that another page already has.

## Edit starts from the stored name

The edit dialog starts from the stored name of the Exercise, not from the name with "(2)" that the same-name rule shows (ADR 0001). So an Exercise shown as "Name (2)" opens as "Name", the name clashes, and the dialog shows the clash message at once. The Owner must rename it before Save. This applies in `draftOf` (`src/lib/exercises/exercises.ts`) and in the `start` value of `src/lib/exercises/ExerciseDialog.svelte`.

## Logged as is fixed once an Exercise has logged Sets

When an Exercise has logged Sets, the Owner cannot change its Logged as (reps or time). So old Sets always fit their Exercise. The rule is `LOGGED_AS_FIXED` in `src/lib/exercises/exercises.ts`. The edit dialog does not show Logged as for such an Exercise.

## The Exercise page

The Exercise page, `src/routes/exercises/[id]/+page.svelte`, shows the Muscles of the Exercise and how a Set of it is logged. Its top app bar is as `DESIGN.md` interaction rules 2 and 3 say: ←, Edit, and one icon button for the item action from `src/lib/exercises/item-action.ts`. These facts are not in `DESIGN.md`:

- The Undo of each item action (`undo` in `itemAction`): Restore brings back a deleted or an Archived Exercise, and Archive undoes a Restore.
- After a Delete, the page goes back.
- An Archived Exercise shows "Archived" under its name.
- At this time nothing refers to an Exercise. So every Exercise page and every row offers Delete, and never Archive, not even a disabled Archive.

## What an Exercise row shows

- A Timed Exercise has no "timed" tag next to its name. Its "Logged as" line already says it.
- On a Muscle Group page, each row is under the heading of its primary Muscle. The heading names the Muscle, so the row does not.
