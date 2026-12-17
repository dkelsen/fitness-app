# Tabs and navigation bar

Source: navigation bar <https://m3.material.io/components/navigation-bar/guidelines>, tabs <https://m3.material.io/components/tabs/guidelines>, FAB <https://m3.material.io/components/floating-action-button/guidelines>.

App component: `MenuSheet` (the ≡ menu: Home, Programs, Exercises, History, Settings) is the app's top-level navigation today. Navigation bar: not built yet. Tabs: not built yet.

## Rules

1. **When the app shows a navigation bar, give it three to five destinations.** M3 confirmed.
   > "Navigation bars provide access to three to five destinations."

2. **When the Owner swipes across the screen, stay on the same destination. Only a tap on the bar changes it.** M3 confirmed.
   > "Swiping across the screen does not navigate between destinations."

3. **When the Owner taps the destination they are on, scroll to the top.** M3 confirmed.
   > "Re-selecting the currently active destination should reset the scroll position to the top."

4. **When you group content on one page, use tabs for related views, not for steps in a sequence.** M3 confirmed.
   > "Use tabs to group related content, not sequential content."

5. **When you use fixed tabs, show four at most. When tabs do not fit, make them scroll.** M3 confirmed.
   > "Avoid using more than four tabs at once"
   > "When a set of tabs can't fit on screen, use scrollable tabs."

6. **When a page has tabs and its rows can be swiped, a sideways swipe acts only on the row. To change tabs, the Owner taps a tab.** M3 warns about the clash but does not pick a winner:
   > "Use caution when placing other swipeable content (such as… list items) in the content area."

   **Our choice:** the row wins, because a wrong delete is worse than an extra tap. Example: on the Program page, swiping an Exercise row left deletes that Exercise; it never moves from the "Push" tab to the "Pull" tab.

7. **When the tab changes and a FAB is shown, hide the FAB for a moment, then show it again.** M3 confirmed.
   > "When tabs are present, the FAB should briefly disappear, then reappear."
