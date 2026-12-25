# Lists, swipe and item menu

Source: lists <https://m3.material.io/components/lists/guidelines>, unless a rule names [cards], [menus] or [navigation bar].

## Row layout

1. **When a list is on a phone, run it edge to edge. A tap on a row opens the page with its details.**

2. **When you lay out rows, put each element in the same place in every row, so the list is easy to scan.**

3. **When a row has label text, keep it short. Put more detail in supporting text under the label: one to three lines.**

4. **When a row needs a short detail such as a count, a date or a price, you may show it as trailing text.**

5. **When a trailing icon only shows status (locked, pinned), make it not interactive. For a trailing action, use an icon button.**

6. **When you size a row, let the tallest element set its height (56, 72 or 88 dp). Center the elements vertically. When the row is 88 dp or taller, or has three or more lines of text, align them to the top.**

7. **When you separate rows, use gaps for a contained list. Use dividers only in an uncontained or complex list, when a stronger separation is needed.**

8. **When a row opens one thing (a single-action row), give it no nested actions. When a row has more actions (a multi-action row), the primary action takes most of the row: the leading and content positions.**

9. **When a row or card has secondary actions, put them at the trailing (right) end. Show two or three at most.**

## Item menu

10. **When a row or card has related actions (Delete, Archive, Duplicate), put them in an overflow menu at its trailing end.** On a card, that is the upper-right or lower-right corner ([cards]). Lists allow a menu as a trailing action (rule 9).

    For the actions of the page itself, see `app-bar-and-actions.md` rules 8–10.

11. **When a menu item cannot be used now, show it disabled. Keep it in the menu.** [menus]

12. **When you draw the overflow button, use the vertical ⋮ icon.** Unconfirmed in M3 text. Android Compose M3 samples use `Icons.Default.MoreVert`. **Our choice:** ⋮.

## Swipe

13. **When a list row has swipe actions, reveal them at the trailing end, so the user swipes from end to start (right to left). The primary action is the last one at the end. A full swipe does it and clears the row and its other actions.** M3 suggests a mix of button styles to show which action matters most.

    Our look: behind the row, show the action's icon on a colored background; for Delete, use the danger color (see `DESIGN.md`).

14. **When you use swipe, use it for actions on an item (such as archive) or for related items (such as cards in a carousel). Never use a swipe to change destination.** [navigation bar]

15. **When a card can be swiped, give it one swipe action only.** [cards]

16. **When a row hides actions behind a swipe, give another way to reach them: a ⋮ button, a single tap, a double tap, a long press or another single-point interaction.**

17. **When a page has tabs, avoid swipeable rows in its content.** See `tabs-and-navigation-bar.md` rule 12.

## Keyboard

18. **When a list has focus, arrow keys move between rows (and between the actions of a multi-action row). Space or Enter acts.**

[cards]: https://m3.material.io/components/cards/guidelines
[menus]: https://m3.material.io/components/menus/guidelines
[navigation bar]: https://m3.material.io/components/navigation-bar/guidelines
