# Dialog and full-screen form

A **basic dialog** is a small box in the middle of the screen that asks one thing. A **full-screen dialog** fills the screen and holds a form. Source: <https://m3.material.io/components/dialogs/guidelines>.

## Rules

1. **When a dialog is the only way, use it. Otherwise prefer a sheet, a snackbar or an in-place change. Low- or medium-priority news goes in a snackbar.** M3 confirmed.
   > "Dialogs are purposefully interruptive, so they should be used sparingly."
   > "Don't use dialogs for low- or medium-priority information. Instead use a snackbar"

2. **When a form has keyboard input, saves on a button, or opens other dialogs, use a full-screen dialog on a phone.** M3 confirmed.
   > "components which require keyboard input, such as form fields; When changes aren't saved instantly; When components within the dialog open additional dialogs."
   > "Full-screen dialogs are for compact breakpoints only… For medium and expanded breakpoints, use a basic dialog."

3. **When you build a full-screen dialog, put a close ✕ at the top left as the only navigation, and a verb such as "Save" at the top right.** M3 confirmed.
   > "the close 'X' icon button should be the only navigation option in the app bar."
   > "To save a selection in a full-screen dialog, use Save."

4. **When the Owner closes a full-screen dialog with unsaved changes, show a basic dialog with two choices: keep editing, or discard.** M3 confirmed.
   > "When someone dismisses a full-screen dialog, a basic dialog should appear to confirm that they want to discard the unsaved changes."

5. **When you label the confirm button, use a verb that says what happens, such as "Save", "Create" or "Delete". Keep the button enabled.** M3 confirmed.
   > "The confirmation action should be clear about what happens next, like Send or Create. Avoid using vague terms like Done, OK, or Close… Don't disable the confirmation button."

   Exception: in a basic dialog where the Owner picks an option (such as a list of choices), disable the confirm until a choice is made. Never disable the dismiss button.
   > "Disable confirming actions (1) until a choice is made. Dismissive actions are never disabled." (the "(1)" points at the example image)

6. **When a basic dialog has actions, give it one or two. One action is an acknowledgement. Two actions are a dismiss ("Cancel") and a confirm. The confirm is nearest the edge (right).** M3 confirmed.
   > "Dialogs should contain a maximum of two actions. If a single action is provided, it must be an acknowledgement action. If two actions are provided, one must be a confirming action, and the other a dismissing action."
   > "The confirmation button is always closest to the edge."

   **Our choice** (look): the dismiss action is a `muted` grey text button, and the confirm stays `accent` (or `danger` for a destructive confirm). M3 gives both actions the same colour; we make the confirm stand out. A single acknowledgement action stays `accent`.

7. **When you write a headline, ask a clear question that names the thing, such as "Delete Bench Press?".** M3 confirmed.
   > "Avoid apologies…, alarm ('Warning!'), or ambiguity ('Are you sure?')." (DO example: "Use location service?")

8. **When a field is invalid on Save, show every error at once, inline next to its field.** M3 confirmed. See `text-and-number-fields.md`.

9. **When Save fails (for example, a network error), show the error in a basic dialog.** M3 confirmed (dialogs guidelines, errors section).

10. **When a basic dialog asks a question, close it on Cancel, Esc, a scrim tap or Back. An alert that needs an answer closes only on one of its actions.** M3 confirmed.
    > "To close a dialog used as an alert, one of its actions must be selected. Other dialogs may be dismissed by: Tapping a Cancel button, if one is shown Selecting an actionable list item Pressing the keyboard Esc key Tapping the scrim (Android, iOS) Tapping the Android system Back button"

11. **When a dialog opens, put focus on its first interactive element. Tab and Shift+Tab cycle inside the dialog.** M3 confirmed.
    > "When a dialog appears, focus should automatically land on the first interactive element within the dialog."

12. **When dialog content scrolls, keep the headline pinned at the top and the buttons at the bottom. Avoid scrolling where you can.** M3 confirmed.
    > "Most dialog content should avoid scrolling. Even when scrolling is required, the dialog title is pinned at the top, with buttons pinned at the bottom."

13. **When a headline is long, put it in the content area of the full-screen dialog, not in its app bar.** M3 confirmed.
    > "In full-screen dialogs, long headlines or headlines of variable lengths (such as translations), can be placed in the content area instead of the app bar."
