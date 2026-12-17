# Bottom sheet

A bottom sheet is a panel that slides up from the bottom of the screen over a dimmed page (the scrim). Source: <https://m3.material.io/components/bottom-sheets/guidelines>. App component: `Sheet` (open with `openSheet(name)`, close with `closeSheet()` in `src/lib/navigation/navigation.ts`). `MessageSheet` and `MenuSheet` build on it.

## Rules

1. **When you need a short menu or a simple choice on a phone, use a modal bottom sheet.** M3 confirmed.
   > "Use a modal bottom sheet as an alternative to inline menus or simple dialogs on mobile."

2. **When a sheet is open, let it close in four ways: an action in the sheet, a tap on the scrim, a swipe down, and Back.** M3 confirmed.
   > "Tapping a menu item or action within the bottom sheet; Tapping the scrim; Swiping the sheet down; Using a close affordance within the bottom sheet's app bar, if available."

   Back closes the sheet with predictive back (see `back-navigation.md`):
   > "Bottom sheet detaches from the left and right edges of the screen to signal it will close."

3. **When a sheet is not full height, show no close button and no "Done".** The scrim, swipe and Back already close it. When a sheet is full screen, show a close button. M3 confirmed.
   > "Display a close affordance in a full-screen modal bottom sheet."

4. **When a sheet opens, let it start at no more than half the screen height.** M3 confirmed.
   > "the initial vertical position of modal bottom sheets is capped at 50% of the screen height."

5. **When the Owner taps the drag handle, move the sheet to its next preset height or close it. When the Owner taps the scrim, always close it.** M3 confirmed.
   > "Selecting the drag handle should toggle through preset heights or close the sheet, while selecting the scrim should always close the bottom sheet."

6. **When a sheet can close by a drag, give a single-tap way too.** The drag handle is focusable, has the button role, and acts on Space and Enter. M3 confirmed.
   > "Include a single-pointer alternative for any action that can be completed by dragging."

7. **When a sheet needs a second step, show the step in the same sheet with a back control at the top left. Never open a sheet on top of a sheet.** Unconfirmed in M3 for sheets. The dialogs page says:
   > "full-screen dialogs are the only dialogs over which other dialogs can appear"

   **Our choice:** never stack sheets.

8. **When a form needs keyboard input or saves on a button, use a full-screen dialog, not a sheet.** See `dialog-and-full-screen-form.md`.

## App status

`Sheet` closes on Back and on a scrim tap. It has no drag-to-close and no focusable drag handle yet (rules 2, 5, 6).
