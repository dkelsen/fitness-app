# Slice 4 gaps: open UI designs

Still images so the Owner can choose.

- **1. Home after a Cycle ends:** 1a is chosen. 1b is dropped.
- **2. Exercise Note:** 2a, 2b and 2c are chosen, with the new "None" (same colour and font as other values, also for Secondary Muscles). 2d is dropped.
- **3. "End Cycle" during a Lifting Session:** not decided.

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
