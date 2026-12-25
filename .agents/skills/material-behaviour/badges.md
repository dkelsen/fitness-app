# Badges

A small mark on an icon that shows a status or a count. Source: <https://m3.material.io/components/badges/guidelines>.

## Rules

1. **When a navigation destination or icon has news, an item count or a status, show a badge on its icon.**

2. **When only "something here" matters, use a small badge (a dot). When a count matters, use a large badge with the number.**

3. **When you place a badge, anchor it at the upper trailing corner, inside the icon's bounds. Keep it in that fixed place, never over the icon.**

4. **When a count is long, show four characters at most, including a "+" (such as "999+").**

5. **When space is tight (app bar), use a small badge.**

6. **When the badge marks a navigation bar destination for news, hide it once the user opens that destination.**

   **Our choice:** a badge that marks a state, such as a sync problem, is not news. It stays until the problem is fixed, even after the user opens the destination.

7. **When a badge uses a custom color, give it at least 3:1 contrast.**

8. **When a badge carries meaning, give it a text label for screen readers. When the control's own label already says it, make the badge decorative.** See `touch-targets-and-accessibility.md`.
