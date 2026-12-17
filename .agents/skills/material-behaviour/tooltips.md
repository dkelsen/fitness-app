# Tooltips

A short label that appears next to an element. Source: <https://m3.material.io/components/tooltips/guidelines>.

App component: not built yet. Limited use on a phone: a tooltip needs a long press, which few people try. Give every icon button an accessible label first (see `touch-targets-and-accessibility.md`).

## Rules

1. **When a button has only an icon (✕, ⋮, ≡), you may add a plain tooltip with its name. When the element already has visible text, add no tooltip.** M3 confirmed.
   > "Plain tooltips briefly describe a UI element. They're best used for labelling UI elements with no text, like icon-only buttons and fields."
   > "Plain tooltips aren't needed when the UI element already has label text"

2. **When the information is needed to finish a task, show it on screen or in a dialog, never only in a tooltip.** M3 confirmed.
   > "Don't hide critical information within tooltips as it's easy to miss. Use an interruptive dialog instead."

3. **When the Owner long-presses an element on a phone, or hovers or focuses it on a desktop, show its tooltip.** M3 confirmed.
   > "To show a tooltip, hover on the parent element on desktop, or tap and hold the element on mobile."
   > "Tooltips can appear when an actionable element, like a button or navigation rail, is hovered or focused."

4. **When the Owner leaves the element, hide the tooltip after 1.5 seconds. Show one tooltip at a time.** M3 confirmed.
   > "Both plain and rich tooltips disappear 1.5 seconds after navigating away from the target region."
   > "Triggering a new tooltip immediately closes any other open tooltip."

5. **When you place a plain tooltip, put it above the element (4 px from a button). In an app bar, put it below.** M3 confirmed.
   > "By default, plain tooltips are positioned directly above the parent element."
   > "If the element is in an app bar, the plain tooltip appears below the element at the same distance."

6. **When a longer explanation is needed (a definition, a new feature), use a rich tooltip: optional subhead, text and up to two text buttons. Do not put a persistent rich tooltip on an icon button.** M3 confirmed.
   > "Rich tooltips can have up to two text buttons."
   > "Avoid using persistent rich tooltips on icon buttons."

7. **When a tooltip is open, keep focus free: do not trap keyboard or screen reader focus in it.** M3 confirmed.
   > "Avoid trapping screen reader and keyboard focus on rich tooltips."

8. **When a long press on a list row enters selection mode, the row shows no tooltip.** Long press on an icon button shows its tooltip; long press on a row selects it (see `reorder-and-selection-mode.md`). **Our choice**, so one gesture has one meaning per element.
