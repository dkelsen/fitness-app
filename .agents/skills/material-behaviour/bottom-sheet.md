# Bottom sheet

A bottom sheet is a panel that slides up from the bottom of the screen over a dimmed page (the scrim). Source: <https://m3.material.io/components/bottom-sheets/guidelines>.

## Rules

1. **When you need a short menu or a simple choice on a phone, use a modal bottom sheet.**

2. **When a sheet is open, let it close in four ways: an action in the sheet, a tap on the scrim, a swipe down, and Back.** A sheet with an app bar can also have a close button there. Back closes the sheet with predictive back (see `back-navigation.md` rule 2).

3. **When a sheet is not full height, show no close button and no "Done".** The scrim, swipe and Back already close it. When a sheet is full screen, show a close button.

4. **When a sheet opens, let it start at no more than half the screen height.** When the content is taller, let the user pull the sheet to full height and scroll inside it.

5. **When the user taps the drag handle, move the sheet to its next preset height or close it. When the user taps the scrim, always close it.**

6. **When a sheet can close by a drag, give a single-tap way too.** The drag handle is focusable, has the button role, and acts on Space and Enter.

7. **When a sheet needs a second step, show the step in the same sheet with a back control at the top left. Never open a sheet on top of a sheet.** Unconfirmed in M3 for sheets. **Our choice:** never stack sheets. For dialogs, M3 lets another dialog appear only over a full-screen dialog (<https://m3.material.io/components/dialogs/guidelines>).

8. **When a form needs keyboard input or saves on a button, use a full-screen dialog, not a sheet.** See `dialog-and-full-screen-form.md`.
