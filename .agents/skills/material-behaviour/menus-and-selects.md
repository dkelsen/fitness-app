# Menus and selects

A menu is a temporary list of actions or options. A select is a text field that opens a menu of options. Sources: menus <https://m3.material.io/components/menus/guidelines>, text fields <https://m3.material.io/components/text-fields/guidelines>.

## Rules

1. **When actions must stay on screen, use a toolbar or app bar. When they can hide until asked, use a menu.** M3 confirmed.
   > "Use a menu to show a temporary set of actions. To show actions on screen at all times, use a toolbar instead."

2. **When the screen is a phone, you may show a long menu as a bottom sheet.** M3 confirmed.
   > "Consider adapting menus into bottom sheets on small screens. They have more space to display additional items and longer labels."

3. **When the Owner taps a button, an icon button, a text field or a chip, or long-presses an item, open the menu next to it.** M3 confirmed.
   > "A menu should open when a person: Selects an element, such as an icon, button, or text field; Performs a specific action to trigger the menu, like right-click or press-and-hold"

4. **When you place a menu, show it below, beside or over the element that opened it. When it would be cut off, flip it so it stays on screen.** M3 confirmed.
   > "If a menu is in a position to be cut off, it should automatically reposition to appear to the left, right, or above the element that generates it."

5. **When a menu item cannot be used now, show it disabled. Keep it in the menu.** M3 confirmed.
   > "When a menu item can only be used under specific conditions, it should appear disabled rather than be removed."

6. **When a menu is open, close it on a choice, a tap outside, Escape or Back.** M3 confirmed.
   > "People expect to exit a menu by: Selecting an option; Tapping Escape or outside of the menu; Using the system back button"

7. **When a menu is single-select, a new choice clears the old one. When it is multi-select, keep it open until the Owner closes it.** M3 confirmed.
   > "Multi-select menus can have many selected items. They stay open until the person dismisses the menu."

8. **When a menu is open, leave the button that opened it as it is, in its pressed state.** M3 confirmed.
   > "Choosing a menu option doesn't change the icon generating the menu."

9. **When items fall into groups, split them with a small gap or a divider. Use dividers, not gaps, in a menu that scrolls and on the web.** M3 confirmed.
   > "Vertical menu items can be grouped by adding a divider or small gap."
   > "Use a divider for: Scrollable menus"
   > "On web, use a divider to separate menu items."

10. **When a menu item has content, give it one action only. Put no button or switch inside an item.** M3 confirmed.
    > "Don't add buttons, switches, or other direct actions into the menu item. Nested elements should only perform one action."

11. **When a field picks one value from a fixed list, use a text field with a dropdown arrow that opens a menu (a select). When the list is long, let the Owner type to filter it.** M3 confirmed.
    > "A dropdown arrow indicates that a text field has a nested selection menu."
    > "As text is entered, the list highlights the nearest matching value, or filters to the items matching the input."

12. **When a menu opens, put focus on its first item. Arrow keys move between items, Space or Enter picks, Escape closes. A disabled item can take focus but cannot be picked.** M3 confirmed.
    > "When a menu opens, focus should be placed on the first menu item."
    > "Disabled menu items can receive focus but aren't selectable."

13. **When you choose between a select and radio buttons, see `selection-controls.md`.** Radio buttons for five or fewer options when space allows.

14. **When a menu item is selected, show it with more than color, such as a checkmark.** M3 confirmed.
    > "Use multiple visual cues like color, shape, and icons to show that an item is selected"

## Our choices

- **Our choice:** on a phone, use a bottom sheet for menus with more than about six items; use a small anchored menu for short ⋮ menus. Unconfirmed in M3 as a number.
- **Our choice:** a submenu is not used. M3 says submenus suit large screens:
  > "Submenus are best used on large screens where there's space."
