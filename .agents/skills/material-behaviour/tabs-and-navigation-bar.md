# Tabs and navigation bar

## Navigation bar

Source: <https://m3.material.io/components/navigation-bar/guidelines>.

1. **When the app has three to five top-level destinations, show them in a navigation bar at the bottom. With fewer than three, use tabs. With more than five, use tabs or a modal expanded navigation rail.**

2. **When you build the bar, use the flexible navigation bar (the shorter M3 Expressive bar), not the baseline bar.** In medium windows its items can be horizontal.

3. **When you fill the bar, keep the same destinations in the same places on every screen. Never scroll them.**

4. **When you label a destination, give every item an icon and a 1–2 word label. Never wrap or cut the label.**

5. **When a destination is active, show it with the active indicator and a filled icon. Inactive items use outlined icons. Only one item is active.**

6. **When the user taps another destination, go there with the top-level transition. Either restore where they left off or reset it; pick one per app.** See `motion-and-transitions.md` rule 4.

7. **When the user taps the destination they are on, scroll to the top.**

8. **When the user swipes across the screen, stay on the same destination. Only a tap on the bar changes it.**

9. **When a page shows the navigation bar, show no toolbar. A sheet, dialog, navigation drawer, the keyboard or another part needed to complete a flow may cover the bar for a moment, but nothing covers it for good. The FAB sits above the bar.** See `app-bar-and-actions.md` rule 19.

10. **When the bar hides on scroll, keep it shown while a screen reader is on.**

## Tabs

Source: <https://m3.material.io/components/tabs/guidelines>.

11. **When you group content on one page, use tabs for related views at the same level, not for steps in a sequence. Put primary tabs under the app bar.**

12. **When a page has tabs, avoid swipeable rows in the tab content, because the user can swipe the content to change tabs.**

    **Our choice**, only when a page must have both: the row wins, and the user taps a tab to change tabs, because a wrong delete is worse than an extra tap.

13. **When you use fixed tabs, show four at most. When tabs do not fit, make them scroll.**

14. **When you label tabs, keep labels short and on one line. Give all tabs an icon or none.**

15. **When the page scrolls, keep the tabs at the top or let them scroll away and come back on scroll up. Never scroll them behind the app bar.**

16. **When the tab changes and a FAB is shown, hide the FAB for a moment, then show it again.** Source: <https://m3.material.io/components/floating-action-button/guidelines>.

17. **When tabs have focus, arrow keys move between tabs and Space or Enter selects.**
