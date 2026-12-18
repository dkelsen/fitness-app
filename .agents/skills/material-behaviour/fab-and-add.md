# FAB and "+ Add"

A FAB (floating action button) is a large button that floats at the lower right of the screen for the main action. Source: FAB <https://m3.material.io/components/floating-action-button/guidelines>, extended FAB <https://m3.material.io/components/extended-fab/guidelines>.

## Rules

1. **When a screen has one most important action, such as create or start, use a FAB at the lower right. Keep it on screen when the page scrolls.** M3 confirmed.
   > "Use a FAB for the most important action on a screen" (Create, Favorite, Share, Start a process)
   > "In compact and medium breakpoints, the best place for the FAB is typically the lower right corner of a screen"
   > "FABs remain in place on scroll."

2. **When a screen has no such action, show no FAB. Show one FAB at most per screen, and none on a card.** M3 confirmed.
   > "FABs are not needed on every screen"
   > "only one extended FAB should be used per screen."
   > "Individual components, such as cards, shouldn't have their own FAB"

3. **When you size the FAB, choose by the layout's visual hierarchy: FAB (56dp), medium FAB (80dp) or large FAB (96dp). M3 marks the medium FAB as most recommended. Do not use the small FAB (40dp).** M3 confirmed.
   > "There are three FAB sizes: FAB Medium FAB (most recommended) Large FAB"
   > "Choose the FAB size based on the visual hierarchy of your layout"
   > "The small FAB is no longer recommended."

4. **When you draw the FAB icon, use a clear, filled icon. Give the FAB an accessible label that says the action, and a tooltip with that label on hover and focus.** M3 confirmed.
   > "Use a filled icon instead of an outlined icon."
   > "When hovering over a FAB on web products, FABs should display a tooltip with an accompanying icon text label."
   > "The accessibility label should describe the action that the button is performing"

5. **When the icon alone is not clear, use an extended FAB with an icon and a 1–2 word label. It may shrink to a FAB on scroll.** M3 confirmed.
   > "Use it when label text helps understand the main action"
   > "The extended FAB's label should clearly describe its action. Use 1–2 words at most."
   > "Extended FABs can collapse into a FAB on scroll and expand on reaching the bottom of the view."

6. **When the FAB action is not available, hide the FAB. Show it only enabled.** M3 confirmed.
   > "Don't disable the FAB. If the action represented in the FAB is unavailable, the FAB shouldn't appear."

7. **When an action is already elsewhere on the screen, keep it off the FAB.** M3 confirmed.
   > "A FAB shouldn't contain notifications or actions found elsewhere on a screen."

8. **When an action is minor or destructive (Archive, Delete), keep it off the FAB.** M3 confirmed.
   > "Avoid using a FAB for minor or destructive actions, such as: Archive or trash"

9. **When the FAB opens a form, grow the FAB into the full-screen dialog (container transform).** M3 confirmed.
   > "Use a container transform pattern to transition a FAB into a full-screen dialog."

10. **When the FAB has many related actions, open a FAB menu from it.** M3 confirmed.
    > "Use a FAB menu when there are many kinds of actions relevant to the FAB."

11. **When you set the focus order, let the FAB come early, and never let it fully hide another element's focus ring.** M3 confirmed.
    > "Ensure the FAB is prioritized in the overall focus order"
    > "Don't completely obscure an actionable element and its focus indicator"

12. **When the Owner adds items inside a list (for example, Exercises in a Workout Day), show "+ Add …" as the last row of that list.** Unconfirmed in M3. **Our choice:** "+ Add …" row for adding within a list; FAB only for the screen's single main create action.

13. **When a snackbar shows, place it above the FAB.** See `snackbar.md` rule 6.
