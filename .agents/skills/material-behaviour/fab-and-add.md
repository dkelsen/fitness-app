# FAB and "+ Add"

A FAB (floating action button) is a large button that floats at the lower right of the screen for the main action. Source: <https://m3.material.io/components/floating-action-button/guidelines>.

App component: FAB: not built yet. "+ Add …" row: page markup.

## Rules

1. **When a screen has one most important action, such as create or start, use a FAB at the lower right. Keep it on screen when the page scrolls.** M3 confirmed.
   > "Use a FAB for the most important action on a screen." (Create, Favorite, Share, Start a process)

2. **When the FAB action is not available, hide the FAB. Show it only enabled.** M3 confirmed.
   > "Don't disable the FAB. If the action… is unavailable, the FAB shouldn't appear."

3. **When an action is already elsewhere on the screen, keep it off the FAB.** M3 confirmed.
   > "A FAB shouldn't contain… actions found elsewhere on a screen."

4. **When an action is minor or destructive (Archive, Delete), keep it off the FAB.** M3 confirmed.
   > "Avoid using a FAB for minor or destructive actions, such as: Archive or trash."

5. **When the FAB opens a form, grow the FAB into the full-screen dialog (container transform).** M3 confirmed.
   > "Use a container transform pattern to transition a FAB into a full-screen dialog."

6. **When the Owner adds items inside a list (for example, Exercises in a Workout Day), show "+ Add …" as the last row of that list.** Unconfirmed in M3. **Our choice:** "+ Add …" row for adding within a list; FAB only for the screen's single main create action.

7. **When a snackbar shows, place it above the FAB.** See `snackbar.md` rule 6.
