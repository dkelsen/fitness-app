# Badges

A small mark on an icon that shows a status or a count. Source: <https://m3.material.io/components/badges/guidelines>.

App component: `Dot` (the red dot: changes cannot sync until the Owner acts) is our small badge. It shows on ≡, on Settings in `MenuSheet`, and on the Settings row that says why. Large badge (with a count): not built yet.

## Rules

1. **When a navigation destination or icon has news or a status, show a badge on its icon.** M3 confirmed.
   > "Badges are used to indicate a notification, item count, or other information relating to a navigation destination."

2. **When only "something here" matters, use a small badge (a dot). When a count matters, use a large badge with the number.** M3 confirmed.
   > "A small badge is a simple circle, used to indicate an unread notification."
   > "A large badge contains label text communicating item count information."

3. **When you place a badge, anchor it at the upper trailing corner, inside the icon's bounds. Keep it in that fixed place.** M3 confirmed.
   > "Anchor badges inside the icon bounding box, at the upper trailing edge of the icon"
   > "Badges have fixed positions. Don't change the position of the badge arbitrarily or place the badge over the icon."

4. **When a count is long, show four characters at most, including a "+" (such as "999+").** M3 confirmed.
   > "The maximum number of characters within large badge label text is four, including a + to indicate more."

5. **When space is tight (app bar), use a small badge.** M3 confirmed.
   > "Use a small badge when spaces are tightly constrained, such as app bars."

6. **When the badge marks a navigation bar destination for news, hide it once the Owner opens that destination.** M3 confirmed.
   > "In navigation bars, hide the badge once the destination has been selected"

   **Our choice:** `Dot` marks a state, not news. It stays until the sync problem is fixed, even after the Owner opens Settings.

7. **When a badge uses a custom color, give it at least 3:1 contrast.** M3 confirmed.
   > "If custom roles are necessary, make sure they have contrast of at least 3:1."

   `danger` on `bg` is 6.4:1.

8. **When a badge carries meaning, give it a text label for screen readers, unless the control's own label already says it.** See `touch-targets-and-accessibility.md`. `Dot` takes `decorative` in that case.
