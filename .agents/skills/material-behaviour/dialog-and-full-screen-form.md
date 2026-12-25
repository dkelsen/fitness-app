# Dialog and full-screen form

A **basic dialog** is a small box in the middle of the screen that asks one thing. A **full-screen dialog** fills the screen and holds a form. Source: <https://m3.material.io/components/dialogs/guidelines>.

## Rules

1. **When a dialog is the only way, use it. Otherwise prefer a sheet, a snackbar or an in-place change. Low- or medium-priority news goes in a snackbar.**

2. **When a form has keyboard input, saves on a button, or opens other dialogs, use a full-screen dialog on a phone. On medium and expanded widths, use a basic dialog.**

3. **When you build a full-screen dialog, put a close ✕ at the top left as the only navigation, and a verb such as "Save" at the top right.**

4. **When the user closes a full-screen dialog with unsaved changes, show a basic dialog with two choices: keep editing, or discard.**

5. **When you label the confirm button, use a verb that says what happens, such as "Save", "Create" or "Delete", not "Done", "OK" or "Close". Keep the button enabled.**

   Exception: in a basic dialog where the user picks an option (such as a list of choices), disable the confirm until a choice is made. Never disable the dismiss button.

6. **When a basic dialog has actions, give it one or two. One action is an acknowledgement. Two actions are a dismiss ("Cancel") and a confirm. The confirm is nearest the edge (right).**

7. **When you write a headline, ask a clear question that names the thing, such as "Delete Holiday photos?". Avoid apologies, alarm ("Warning!") and ambiguity ("Are you sure?").**

8. **When a field is invalid on Save, show every error at once, inline next to its field.** See `text-and-number-fields.md`.

9. **When Save fails (for example, a network error), show the error in a basic dialog.**

10. **When a basic dialog asks a question, close it on Cancel, a choice from its list, Esc, a scrim tap or Back. An alert that needs an answer closes only on one of its actions.**

11. **When a dialog opens, put focus on its first interactive element. Tab and Shift+Tab cycle inside the dialog.**

12. **When dialog content scrolls, keep the headline pinned at the top and the buttons at the bottom. Avoid scrolling where you can.**

13. **When a headline is long or its length varies (such as a translation), put it in the content area of the full-screen dialog, not in its app bar.**
