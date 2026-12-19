# Tabs and navigation bar

Source: navigation bar <https://m3.material.io/components/navigation-bar/guidelines>, tabs <https://m3.material.io/components/tabs/guidelines>, FAB <https://m3.material.io/components/floating-action-button/guidelines>.

## Navigation bar

1. **When the app has three to five top-level destinations, show them in a navigation bar at the bottom. With fewer than three, use tabs. With more than five, use tabs or a modal expanded navigation rail.** M3 confirmed.
   > "Navigation bars provide access to three to five destinations."
   > "Don't use a navigation bar for fewer than three destinations. Instead, use tabs."
   > "For products with more than five navigation items, don't use a navigation bar"

2. **When you build the bar, use the flexible navigation bar (the shorter M3 Expressive bar).** M3 confirmed.
   > "A new flexible navigation bar was introduced to replace the baseline navigation bar. It's shorter and supports horizontal navigation items in medium windows."

3. **When you fill the bar, keep the same destinations in the same places on every screen. Never scroll them.** M3 confirmed.
   > "Destinations don't change. They should be consistent across app screens."
   > "Navigation bar destinations have fixed positions. Don't scroll them or modify their positions."

4. **When you label a destination, give every item an icon and a 1–2 word label. Never wrap or cut the label.** M3 confirmed.
   > "All navigation items require a label text. It should be 1-2 words."
   > "Don't wrap or truncate text as it can make the label hard to understand"

5. **When a destination is active, show it with the active indicator and a filled icon. Inactive items use outlined icons. Only one item is active.** M3 confirmed.
   > "Use a filled icon for the active destination and outlined icons for inactive destinations."
   > "Don't use the active indicator for more than one destination at a time"

6. **When the Owner taps another destination, go there with the top-level transition. Either restore where they left off or reset it; pick one per app.** M3 confirmed. See `motion-and-transitions.md` rule 4.
   > "It can either remember where you left off, or reset to the default view."

7. **When the Owner taps the destination they are on, scroll to the top.** M3 confirmed.
   > "Re-selecting the currently active destination should reset the scroll position to the top of the page."

8. **When the Owner swipes across the screen, stay on the same destination. Only a tap on the bar changes it.** M3 confirmed.
   > "Swiping across the screen does not navigate between destinations, and is not supported by the navigation bar."

9. **When a page shows the navigation bar, show no toolbar. A sheet, dialog or the keyboard may cover the bar for a moment, but nothing covers it for good. The FAB sits above the bar.** M3 confirmed. See `app-bar-and-actions.md` rule 19.
   > "Navigation bars can be temporarily covered by dialogs, bottom sheets, navigation drawers, the on-screen keyboard, or other elements needed to complete a flow. They should not be permanently obstructed on any screen."
   > "The floating action button (FAB) is placed above the navigation bar."

10. **When the bar hides on scroll, keep it shown while a screen reader is on.** M3 confirmed.
    > "Upon scroll, the navigation bar can appear or disappear. Don't hide the navigation bar on scroll when a screen reader is active."

## Tabs

11. **When you group content on one page, use tabs for related views at the same level, not for steps in a sequence. Put primary tabs under the app bar.** M3 confirmed.
    > "Use tabs to group related content, not sequential content."
    > "Primary tabs are placed at the top of the content pane under app bars."

12. **When a page has tabs, avoid swipeable rows in the tab content, because the Owner can swipe the content to change tabs.** M3 confirmed.
    > "To navigate between tabs, users can swipe left or right within the content area."
    > "Avoid placing swipeable items in the content area of a UI that has tabs, as the user may mistakenly swipe the wrong component"

    **Our choice**, only when a page must have both: the row wins, and the Owner taps a tab to change tabs, because a wrong delete is worse than an extra tap.

13. **When you use fixed tabs, show four at most. When tabs do not fit, make them scroll.** M3 confirmed.
    > "Avoid using more than four tabs at once"
    > "When a set of tabs can't fit on screen, use scrollable tabs."

14. **When you label tabs, keep labels short and on one line. Give all tabs an icon or none.** M3 confirmed.
    > "Tab labels should be short and succinct."
    > "Don't use tabs with both icons and text labels on only some tabs, but not others"

15. **When the page scrolls, keep the tabs at the top or let them scroll away and come back on scroll up. Never scroll them behind the app bar.** M3 confirmed.
    > "When a screen scrolls up and down through content, tabs can either be fixed to the top of the screen, or scroll off the screen. If they scroll off the screen, they will return when the user scrolls upward."
    > "Don't scroll tabs behind app bars."

16. **When the tab changes and a FAB is shown, hide the FAB for a moment, then show it again.** M3 confirmed.
    > "When tabs are present, the FAB should briefly disappear, then reappear."

17. **When tabs have focus, arrow keys move between tabs and Space or Enter selects.** M3 confirmed.
    > "Arrow Focus lands on the next available navigation destination Space or Enter Activates the focused navigation destination"
