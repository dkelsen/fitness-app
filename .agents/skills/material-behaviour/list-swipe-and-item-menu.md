# Lists, swipe and item menu

Source: lists <https://m3.material.io/components/lists/guidelines>, cards <https://m3.material.io/components/cards/guidelines>, navigation bar <https://m3.material.io/components/navigation-bar/guidelines>.

## Row layout

1. **When a list is on a phone, run it edge to edge. A tap on a row opens the page with its details.** M3 confirmed.
   > "Lists should extend edge-to-edge in compact windows. Selecting a list item should open a page with the details."

2. **When you lay out rows, put each element in the same place in every row, so the list is easy to scan.** M3 confirmed.
   > "Place supporting visuals and primary text in the same position in each list item. Don't vary the position of elements within a list."

3. **When a row has label text, keep it short. Put more detail in supporting text under the label: one to three lines.** M3 confirmed.
   > "Keep label text brief. To ensure list items are scannable: Limit supporting text to one to three lines"

4. **When a row needs a short detail such as a count, a date or a price, you may show it as trailing text.** M3 confirmed.
   > "Trailing text can provide additional meta-information about a list item, such as a price, count, or other details."

5. **When a trailing icon only shows status (locked, pinned), make it not interactive. For a trailing action, use an icon button.** M3 confirmed.
   > "A trailing icon shows an item's status, like locked or pinned. It isn't interactive. To add a trailing action, use an icon button instead."

6. **When you size a row, let the tallest element set its height (56, 72 or 88 dp). Center the elements vertically. When the row is 88 dp or taller, or has three or more lines of text, align them to the top.** M3 confirmed.
   > "The tallest element within a list item determines the list item's height - either 56dp, 72dp, or 88dp"
   > "In most cases, elements in a list item are middle-aligned"
   > "If a list is 88dp or larger, or contains three or more lines of text, elements are top-aligned"

7. **When you separate rows, use gaps for a contained list. Use dividers only when a stronger separation is needed.** M3 confirmed.
   > "Use gaps for contained lists. Gaps leverage expressive shape and containment tactics. Limit dividers to uncontained or complex lists, only when a stronger visual separation is necessary."

8. **When a row opens one thing (a single-action row), give it no nested actions. When a row has more actions (a multi-action row), the primary action takes most of the row.** M3 confirmed.
   > "Single-action list items: Can't have secondary nested actions"
   > "The primary action should take up the majority of the space in the leading and content positions."

9. **When a row or card has secondary actions, put them at the trailing (right) end. Show two or three at most.** M3 confirmed.
   > "Place secondary actions, like a bookmark or menu, in the trailing position. Limit trailing actions to two or three."

## Item menu

10. **When a row or card has related actions (Delete, Archive, Duplicate), put them in an overflow menu at its trailing end.** M3 confirmed for cards; lists allow a menu as a trailing action (rule 9).
    > "Overflow menus contain related actions. They are typically placed in the upper-right or lower-right corner of a card."

    For the actions of the page itself, see `app-bar-and-actions.md` rules 8–10.

11. **When a menu item cannot be used now, show it disabled. Keep it in the menu.** M3 confirmed.
    > "it should appear disabled rather than be removed."

12. **When you draw the overflow button, use the vertical ⋮ icon.** Unconfirmed in M3 text. Android Compose M3 samples use `Icons.Default.MoreVert`. **Our choice:** ⋮.

## Swipe

13. **When a list row has swipe actions, reveal them at the trailing end, so the Owner swipes from end to start (right to left). The primary action is the last one at the end. A full swipe does it and clears the row.** M3 confirmed.
    > "On Android, list items can reveal buttons on swipe. Use a mix of button styles for visual interest and hierarchy. The primary action must be the final end-aligned option. A full swipe triggers this action, clearing the list item and all other actions off-screen."

    Our look: behind the row, show the action's icon on a colored background; for Delete, use the `danger` color (see `DESIGN.md`).

14. **When you use swipe, use it for actions on an item (such as archive) or for related items. Never use a swipe to change destination.** M3 confirmed.
    > "Swipe behavior should be reserved for related items, such as cards in a carousel, or actions such as archiving a list item."

15. **When a card can be swiped, give it one swipe action only.** M3 confirmed.
    > "A card should only have one swipe action assigned to it"

16. **When a row hides actions behind a swipe, give another way to reach them, such as a ⋮ button or a long press.** M3 confirmed.
    > "Swipeable list items should include alternative ways to access hidden actions, such as a more icon."
    > Alternatives: "Single tap Double tap Long press Other single-point interactions"

17. **When a page has tabs, avoid swipeable rows in its content.** See `tabs-and-navigation-bar.md` rule 12.

## Keyboard

18. **When a list has focus, arrow keys move between rows (and between the actions of a multi-action row). Space or Enter acts.** M3 confirmed.
    > "After an element is focused, a person should be able to navigate within the list using arrow keys."
    > "All list items must be able to be activated using the Space or Enter key."
