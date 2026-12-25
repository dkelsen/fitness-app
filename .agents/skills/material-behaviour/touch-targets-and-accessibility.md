# Touch targets and accessibility

Behaviour that makes the app usable by touch, keyboard and screen reader. Source: accessibility designing <https://m3.material.io/foundations/designing> (tabs: color contrast, structure, flow, elements), unless a rule names another page.

These rules apply to every component.

## Targets

1. **When an element takes a tap, make its target at least 48 × 48 px, even if the icon is smaller (such as 24 × 24).** Pad the element; do not grow the icon.

2. **When targets sit side by side, keep 8 px or more between them.**

3. **When you make a dense layout, keep switches, checkboxes and radio buttons at 48 px targets.** Source: <https://m3.material.io/components/checkbox/guidelines>.

## Labels

4. **When a button or icon has no visible text (✕, ⋮, ≡, +), or its text does not say enough, give it an accessible label (`aria-label`) that says its purpose, not its shape.**

5. **When a label is written, leave out the role word ("button", "menu").** The role comes from the element.

6. **When several buttons share generic text (many "Delete" buttons in a list), add the item name to each label: "Delete Holiday photos".**

7. **When a visual cue carries meaning (a status dot, a progress indicator, an error icon), label it.**

## Focus

8. **When you lay out a page, let the focus order follow the source order: top to bottom, start to end. Set a custom tab order only for a real need.**

9. **When a dialog or sheet opens, move focus into it, to an interactive element such as a text field. When it closes, return focus to the element that opened it.**

10. **When an element has keyboard focus, show a visible focus state. This applies to all interactive components.** Source: <https://m3.material.io/foundations/interaction/states>.

    **Our choice:** a 2 px outline in the accent color with a 2 px offset (`:focus-visible`), so touch taps show no ring.

11. **When an action needs a drag or swipe, give a single-tap way too.** See `reorder-and-selection-mode.md` and `bottom-sheet.md`.

## Contrast

12. **When you place text, give it at least 4.5:1 contrast (3:1 for large text). When a control's container or a meaningful non-text element must be seen, give it 3:1. Disabled items need not meet this.** A sheet's drag handle is a focusable control (see `bottom-sheet.md`), so it needs 3:1. `DESIGN.md` says which colors to use for text and controls.

13. **When color shows meaning (danger, on/off), add a second cue: text, an icon, a shape or motion.**
