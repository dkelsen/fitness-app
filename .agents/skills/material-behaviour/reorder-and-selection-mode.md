# Reorder and selection mode

Move items in a list by drag, and select many items at once. The source page follows each rule.

## Reorder

1. **When the user reorders a list, let them long-press an item and drag it to its new place.** [gestures]

2. **When an item can be dragged or swiped, give a single-tap way to do the same too, such as "Move up" and "Move down" in its ⋮ menu.** [bottom sheets] [cards]

3. **When a list can be reordered, show a drag handle (⠿) at the trailing end of each row. A drag on the handle starts at once, with no long press.** Unconfirmed in M3: the M3 pages name no list drag handle. **Our choice:** show the handle, so the user can see the list can be reordered and the long press stays free for selection (rule 6).

4. **When an item is lifted, raise it above the list (use the raised surface color). Save the new order when it is dropped.** M3 says this for [cards]; the [lists] page shows a "Dragged" state only.

   **Our choice:** move the other rows aside as the item passes. Unconfirmed in M3 for lists.

5. **When the order changes by a drop, give no confirm and no snackbar.** The user can drag it back. **Our choice.**

## Selection mode

6. **When the user long-presses an item, select it and enter selection mode. Each tap then toggles one more item.** A shortcut, such as a tap on the item's avatar, may do the same as the long press. [selection]

7. **When long press and drag already reorder items, do not use long press and drag to select many items at once.** [selection]

8. **When items are selected, show it with a check mark, a checkbox, a change of surface color, or a combination.** [selection] Never use the color change alone (see `touch-targets-and-accessibility.md` rule 13).

9. **When selection mode ends, it ends because the user unselected every item or used an action on the toolbar.** [selection] Back also ends it (see `back-navigation.md`: Back closes the topmost temporary state). Unconfirmed in M3 for Back.

10. **When selection mode is on, replace the app bar with a selection bar: ✕ at the left, the count ("3 selected"), and the actions for the selected items (such as Delete, Archive) at the right.** Unconfirmed in M3: the app bar page has no contextual app bar. M3 only says that actions are on "the toolbar", and that a vibrant toolbar color can show a temporary change of the page, such as an edit mode. **Our choice:** a selection bar in the app bar's place. ✕ clears the selection.

11. **When a list is in selection mode, use one mode only. A list is single-action or multi-select, never both at once.** [lists]

12. **When a delete removes many selected items, delete at once and show Undo.** Follows from `delete-and-undo.md` rule 1. **Our choice.**

[gestures]: https://m3.material.io/foundations/interaction/gestures
[selection]: https://m3.material.io/foundations/interaction/selection
[lists]: https://m3.material.io/components/lists/guidelines
[cards]: https://m3.material.io/components/cards/guidelines
[bottom sheets]: https://m3.material.io/components/bottom-sheets/guidelines
