# List swipe and item menu

Source: lists <https://m3.material.io/components/lists/guidelines>, cards <https://m3.material.io/components/cards/guidelines>, menus <https://m3.material.io/components/menus/guidelines>.

App component: list rows are page markup today. Item menu: not built yet (use a `Sheet` with menu rows until a menu exists; never open it from another sheet).

## Rules

1. **When a list row has swipe actions, put the primary action at the end. A full swipe does it and clears the row.** M3 confirmed.
   > "The primary action must be the final end-aligned option. A full swipe triggers this action, clearing the list item and all other actions off-screen."

2. **When a row hides actions behind a swipe, give another way to reach them, such as a ⋮ button or a long press.** M3 confirmed.
   > "Swipeable list items should include alternative ways to access hidden actions, such as a more icon."
   > Alternatives: "Single tap, Double tap, Long press, Other single-point interactions."
   > "any dragging and swiping interactions need a single-pointer alternative, like selecting the same actions from a menu."

3. **When a row or card has secondary actions, put them at the trailing (right) end. Show two or three at most.** M3 confirmed.
   > "Place secondary actions, like a bookmark or menu, in the trailing position. Limit trailing actions to two or three."

4. **When an item has related actions (Delete, Archive, Duplicate), put them in an overflow menu at the top right or bottom right.** M3 confirmed.
   > "Overflow menus contain related actions. They are typically placed in the upper-right or lower-right corner of a card."
   > "tapping a card, or pressing and holding, should open a menu… That menu could also contain an action to delete the card."

5. **When a menu item cannot be used now, show it disabled. Keep it in the menu.** M3 confirmed.
   > "it should appear disabled rather than be removed."

6. **When you draw the overflow button, use the vertical ⋮ icon.** Unconfirmed in M3 text. Android Compose M3 samples use `Icons.Default.MoreVert`. **Our choice:** ⋮.

7. **When a row has swipe actions, the Owner swipes it from right to left to show them. Behind the row, show the action's icon on a colored background; for Delete, use the `danger` color.** Unconfirmed in M3. **Our choice.** Example: swipe an Exercise row left, a red area with a trash icon appears on the right, and a full swipe deletes the row with an Undo snackbar.

8. **When a page has tabs and swipeable rows, a sideways swipe acts only on the row, never changes the tab.** See `tabs-and-navigation-bar.md` rule 6.
