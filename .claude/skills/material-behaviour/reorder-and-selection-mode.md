# Reorder and selection mode

Move items in a list by drag, and select many items at once. Sources: gestures <https://m3.material.io/foundations/interaction/gestures>, selection <https://m3.material.io/foundations/interaction/selection>, lists <https://m3.material.io/components/lists/guidelines>, bottom sheets <https://m3.material.io/components/bottom-sheets/guidelines>.

App component: not built yet. Likely uses: the order of Exercises in a Workout Day and of Workout Days in a Program.

## Reorder

1. **When the Owner reorders a list, let them long-press an item and drag it to its new place.** M3 confirmed.
   > "A long press and drag allows people to reorder content."
   > "A list can be reordered by dragging a list item" (lists and gestures pages)

2. **When an item can be dragged, give a single-tap way to move it too, such as "Move up" and "Move down" in its ⋮ menu.** M3 confirmed.
   > "Include a single-pointer alternative for any action that can be completed by dragging." (bottom sheets accessibility)
   > "any dragging and swiping interactions need a single-pointer alternative, like selecting the same actions from a menu." (lists)

3. **When a list can be reordered, show a drag handle (⠿) at the trailing end of each row. A drag on the handle starts at once, with no long press.** Unconfirmed in M3: the M3 pages name no list drag handle. **Our choice:** show the handle, so the Owner can see the list can be reordered and the long press stays free for selection (rule 6).

4. **When an item is lifted, raise it above the list (use the `raised` color) and move the other rows aside as it passes. Save the new order when it is dropped.** Unconfirmed in M3 text (the lists page shows a "Dragged" state only). **Our choice.**

5. **When the order changes by a drop, give no confirm and no snackbar.** The Owner can drag it back. **Our choice.**

## Selection mode

6. **When the Owner long-presses an item, select it and enter selection mode. Each tap then toggles one more item.** M3 confirmed.
   > "To select an item and enter selection mode, long press the item or use a shortcut, such as tapping the item's avatar. To select additional items, tap each of them."

7. **When long press and drag already reorder items, do not use long press and drag to select many items at once.** M3 confirmed.
   > "Don't use this gesture combination if it's already in use to pick up and move items, like cards."

8. **When items are selected, show it with a check mark or checkbox and a change of surface color.** M3 confirmed.
   > "Selections are displayed using a check mark icon, a checkbox component, a change in surface color, or a combination."

9. **When selection mode ends, it ends because the Owner unselected every item or used an action on the toolbar.** Back also ends it (see `back-navigation.md`: Back closes the topmost temporary state). M3 confirmed for the first part.
   > "To exit a selection mode, tap each selected item until they're unselected, or tap an action on the toolbar."

10. **When selection mode is on, replace the top app bar with a selection bar: ✕ at the left, the count ("3 selected"), and the actions for the selected items (such as Delete, Archive) at the right.** Unconfirmed in M3: the latest app bar page has no contextual app bar. M3 only says actions are on "the toolbar". **Our choice:** a selection bar in the app bar's place. ✕ clears the selection.

11. **When a list is in selection mode, use one mode only. A list is single-action or multi-select, never both at once.** M3 confirmed.
    > "A list can have only one selection mode at a time."

12. **When a delete removes many selected items, delete at once and show Undo.** See `delete-and-undo.md`.

## Likely use

Selection mode is unlikely soon: FitAlly lists are short and are edited one item at a time. Build it only when a screen needs bulk actions.
