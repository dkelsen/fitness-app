# FAB and "+ Add"

A FAB (floating action button) is a large button that floats at the lower right of the screen for the main action. Source: FAB <https://m3.material.io/components/floating-action-button/guidelines>. Rules 2 and 5 also use extended FAB <https://m3.material.io/components/extended-fab/guidelines>.

## Rules

1. **When a screen has one most important action, such as create, favorite, share or start, use a FAB. On compact and medium widths, put it at the lower right. Keep it on screen when the page scrolls.**

2. **When a screen has no such action, show no FAB. Show one FAB at most per screen, and none on a card.**

3. **When you size the FAB, choose by the layout's visual hierarchy: FAB (56dp), medium FAB (80dp) or large FAB (96dp). M3 marks the medium FAB as most recommended. Do not use the small FAB (40dp).**

4. **When you draw the FAB icon, use a clear, filled icon. Give the FAB an accessible label that says the action, and a tooltip with that label on hover and focus.**

5. **When the icon alone is not clear, use an extended FAB with an icon and a 1–2 word label. It may shrink to a FAB on scroll, and grow again at the bottom of the view.**

6. **When the FAB action is not available, hide the FAB. Show it only enabled.**

7. **When an action is already elsewhere on the screen, keep it off the FAB. Put no notifications on it either.**

8. **When an action is minor or destructive (Archive, Delete), keep it off the FAB.**

9. **When the FAB opens a form, grow the FAB into the full-screen dialog (container transform).** Source: <https://m3.material.io/components/dialogs/guidelines>.

10. **When the FAB has many related actions, open a FAB menu from it.**

11. **When you set the focus order, let the FAB come early, and never let it fully hide another element or its focus ring.**

12. **When the user adds items inside a list (for example, tasks in a project), show "+ Add …" as the last row of that list.** Unconfirmed in M3. **Our choice:** "+ Add …" row for adding within a list; FAB only for the screen's single main create action.

13. **When a snackbar shows, place it above the FAB.** See `snackbar.md` rule 6.
