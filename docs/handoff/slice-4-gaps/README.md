# Slice 4 gaps: open UI designs

## Notes: A is chosen

![](6-all-notes.png)

**The Owner chose A.** The Owner rejected 4a (the Exercise Note on its own line with a pin icon). Two notes, now named "Exercise Note" (permanent) and "Session Note" (today). In all six, the Session Note is behind the note button and last session's note is under the Set boxes.

| Version | Where the Exercise Note is                                          | 48px tap areas, 8px apart                         |
| ------- | ------------------------------------------------------------------- | ------------------------------------------------- |
| A       | On the range's line                                                 | Name block as target; 4px from the buttons beside |
| B       | Behind the note button, with the Session Note                       | Fine                                              |
| C       | Own line directly under the range                                   | Name block as target; 4px from the buttons beside |
| D       | Under the Set boxes, with last session's note                       | **Trouble:** two 20px lines, 4px apart            |
| E       | In full under the range until the first Set; then behind the button | Name block as target; 4px from the buttons beside |
| F       | At the top of the Log a Set sheet                                   | Fine                                              |

Single screens: [A](6a.png), [B](6b.png), [C](6c.png), [D](6d.png), [E](6e.png), [F card](6f-1-card.png), [F sheet](6f-2-log-a-set.png). The sections below are earlier rounds; 4a to 4c still show the old names.

Still images so the Owner can choose.

- **1. Home after a Cycle ends:** 1a is chosen. 1b is dropped.
- **2. Exercise Note:** 2a, 2b and 2c are chosen, with the new "None" (same colour and font as other values, also for Secondary Muscles). 2d is dropped.
- **3. "Finish first" dialog:** 3d is chosen.
- **Program note:** the Prescription Note is removed completely (logging page, Workout Day page, Program page rows, Prescription dialog). Two notes are left: the Exercise Note (permanent, one for each Exercise) and the Lifting Session Note (this session only, shown once more next time as last session's note).
- **Cycle Day:** one numbered place in a Cycle Week, filled by a Workout Day. "Workout Day" stays where the Program's day is meant.
- **4. Notes on the logging page:** version A of `6-all-notes.png` is chosen. 4a, 4b and 4c are dropped.

Phone screenshots at 390×844. The code on this branch is a throwaway and is never merged.

## 1. Home after a Cycle ends by itself

"Start a Cycle" opens the start form with that Program already picked.

| 1a. Plain                        | 1b. With a summary                 | 1c. Plain, last Workout Day skipped   |
| -------------------------------- | ---------------------------------- | ------------------------------------- |
| ![](1a-cycle-finished-plain.png) | ![](1b-cycle-finished-summary.png) | ![](1c-cycle-finished-after-skip.png) |
| Like "No Cycle running".         | Adds Cycle Weeks and days done.    | The snackbar offers Undo.             |

| After "Start a Cycle" (all versions)     |
| ---------------------------------------- |
| ![](1d-start-a-cycle-program-picked.png) |
| The Program is already picked.           |

## 2. The Exercise Note outside logging

### Note as a field (2a to 2c)

| 2a. Exercise page                  | 2b. No note                       | 2c. Edit Exercise                    |
| ---------------------------------- | --------------------------------- | ------------------------------------ |
| ![](2a-exercise-page-note.png)     | ![](2b-exercise-page-no-note.png) | ![](2c-edit-exercise-note-field.png) |
| "Note" is below Secondary Muscles. | It says "None".                   | A multi-line "Note" field.           |

### Alternative: note as a card (2d)

| 2d. Card on the Exercise page         | 2d. After a tap on the card      |
| ------------------------------------- | -------------------------------- |
| ![](2d-1-exercise-page-note-card.png) | ![](2d-2-note-sheet.png)         |
| The whole card is the tap target.     | A sheet edits the note directly. |

The image set has no card without a note.

## 3. "End Cycle" during a Lifting Session

The dialog when the Owner taps "End Cycle" while "Push" is in progress, over the Programs page.

| 3a                              | 3b                                       |
| ------------------------------- | ---------------------------------------- |
| ![](3a-finish-push-first.png)   | ![](3b-finish-lifting-session-first.png) |
| Names the Workout Day. No body. | Names the Lifting Session. No body.      |

| 3c                             | 3d                                   |
| ------------------------------ | ------------------------------------ |
| ![](3c-still-in-progress.png)  | ![](3d-finish-before-end.png)        |
| Says which one is in progress. | Also says what to do before the end. |

The text names the action that was tapped. 3a to 3d show the "End Cycle" wording; the prototype has no End Cycle button. 3e is the chosen 3d wording from "Start a Cycle":

| 3e. From "Start a Cycle"                    |
| ------------------------------------------- |
| ![](3e-finish-first-from-start-a-cycle.png) |

## 4. Notes on the logging page

Same data in all three: Bench Press has all three notes, Shoulder Press has only an Exercise Note, the Superset has none. Empty notes take no space. Last session's note is the line under the Set boxes.

### Part-way

| 4a. Exercise Note line                                   | 4b. Two lines, no button          | 4c. Button and one sheet                    |
| -------------------------------------------------------- | --------------------------------- | ------------------------------------------- |
| ![](4a-1-logging.png)                                    | ![](4b-1-logging.png)             | ![](4c-1-logging.png)                       |
| Exercise Note is a line; the button is for this session. | Named lines, also "Last session". | No note on the card; the button opens both. |

The 48px tap areas of the lines have 8px between them and the Set boxes (4a, 4b). Save in the note editor returns to the card in 4a and 4b, and to the Notes sheet in 4c.

### After a tap on the note

| 4a. Exercise Note line         | 4b. Two lines, no button        | 4c. Button and one sheet  |
| ------------------------------ | ------------------------------- | ------------------------- |
| ![](4a-2-exercise-note.png)    | ![](4b-2-session-note.png)      | ![](4c-2-notes-sheet.png) |
| Tap on the Exercise Note line. | Tap on the "This session" line. | Tap on the note button.   |

### ⋮ menu of an Exercise without notes

| 4a. Exercise Note line                    | 4b. Two lines, no button                  | 4c. Button and one sheet          |
| ----------------------------------------- | ----------------------------------------- | --------------------------------- |
| ![](4a-3-menu-no-notes.png)               | ![](4b-3-menu-no-notes.png)               | ![](4c-3-menu-no-notes.png)       |
| One item for each note; opens the editor. | One item for each note; opens the editor. | "Add note" opens the Notes sheet. |

## 5. "Cycle Day"

| Home                  | Workout Day page                   | Its ⋮ menu                  |
| --------------------- | ---------------------------------- | --------------------------- |
| ![](5-home.png)       | ![](5-workout-day.png)             | ![](5-workout-day-menu.png) |
| "Cycle Day 2 · Next". | Under the title; no Program notes. | "Skip this Cycle Day".      |
