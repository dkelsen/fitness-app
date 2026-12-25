# Tooltips

A short label that appears next to an element. Source: <https://m3.material.io/components/tooltips/guidelines>.

Limited use on a phone: a tooltip needs a long press, which few people try. Give every icon button an accessible label first (see `touch-targets-and-accessibility.md`).

## Rules

1. **When a button or field has no text (✕, ⋮, ≡), you may add a plain tooltip with its name. When the element already has visible text, add no tooltip.**

2. **When the information is needed to finish a task, show it on screen or in a dialog, never only in a tooltip.**

3. **When the user long-presses an element on a phone, or hovers or focuses it on a desktop, show its tooltip.**

4. **When the user leaves the element, hide the tooltip after 1.5 seconds. Show one tooltip at a time: a new one closes the open one at once.**

5. **When you place a plain tooltip, put it above the element (4 px from a button). In an app bar, put it below, at the same distance.**

6. **When a longer explanation is needed (a definition, a new feature), use a rich tooltip: optional subhead, text and up to two text buttons. Do not put a persistent rich tooltip on an icon button.**

7. **When a tooltip is open, keep focus free: do not trap keyboard or screen reader focus in it.**

8. **When a long press on a list row enters selection mode, the row shows no tooltip.** Long press on an icon button shows its tooltip; long press on a row selects it (see `reorder-and-selection-mode.md`). **Our choice**, so one gesture has one meaning per element.
