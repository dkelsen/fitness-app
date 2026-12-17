# Touch targets and accessibility

Behaviour that makes the app usable by touch, keyboard and screen reader. Sources: accessibility designing <https://m3.material.io/foundations/designing> (tabs: color contrast, structure, flow, elements), states <https://m3.material.io/foundations/interaction/states>.

App component: applies to every component in `src/lib/components/`.

## Targets

1. **When an element takes a tap, make its target at least 48 × 48 px, even if the icon is smaller.** Pad the element; do not grow the icon. M3 confirmed.
   > "an icon may appear to be 24 x 24dp, but the padding surrounding it comprises the full 48 x 48dp touch target."
   > "For most platforms, consider making touch targets at least 48 x 48dp."

2. **When targets sit side by side, keep 8 px or more between them.** M3 confirmed.
   > "In most cases, targets separated by 8dp of space or more promote balanced information density and usability."

3. **When you make a dense layout, keep switches, checkboxes and radio buttons at 48 px targets.** M3 confirmed.
   > "Don't apply density to checkboxes by default — this lowers their targets below our best practice of 48x48 CSS pixels."

## Labels

4. **When a button or icon has no visible text (✕, ⋮, ≡, +), give it an accessible label (`aria-label`) that says its purpose, not its shape.** M3 confirmed.
   > "Interactive icons or buttons with no visible text or not enough context in the text" need labels.
   > "The accessibility labels for these icons describe their purpose—NOT what the icon looks like"

5. **When a label is written, leave out the role word ("button", "menu").** The role comes from the element. M3 confirmed.
   > "Do not use an element role (for example, button or menu) in your label."

6. **When several buttons share generic text (many "Delete" buttons in a list), add the item name to each label: "Delete Bench Press".** M3 confirmed.
   > "Buttons with generic text (for example, "Save" when there are multiple such buttons on a page)" need labels.

7. **When a visual cue carries meaning (the red sync `Dot`, a progress indicator, an error icon), label it.** M3 confirmed.
   > "Visual cues (including progress bars and error handling)" and "Meaningful icons (such as status icons)" need labels.

## Focus

8. **When you lay out a page, let the focus order follow the source order: top to bottom, start to end. Set a custom tab order only for a real need.** M3 confirmed.
   > "The default order follows the DOM (the order of content as it's written in the source code)"

9. **When a dialog or sheet opens, move focus into it. When it closes, return focus to the element that opened it.** M3 confirmed.
   > "Focus is set to the dialog component, likely to a specific interactive element within the dialog such as a text input field or edit button"
   > "When the user closes or cancels the dialog, focus returns to the interactive element that initiated the action"

10. **When an element has keyboard focus, show a visible focus state.** M3 confirmed.
    > "Focus states apply to all interactive components."

    **Our choice:** a 2 px `accent` outline with a 2 px offset (`:focus-visible`), so touch taps show no ring.

11. **When an action needs a drag or swipe, give a single-tap way too.** See `reorder-and-selection-mode.md` and `bottom-sheet.md`.

## Contrast

12. **When you place text, give it at least 4.5:1 contrast (3:1 for large text). When a control's container or a meaningful non-text element must be seen, give it 3:1. Disabled items need not meet this.** M3 confirmed.
    > "Small text: At least 4.5:1 against the background"
    > "Some non-text elements, such as button containers, should meet a contrast ratio of 3:1"
    > "Disabled states do not need to meet contrast requirements."

    Our tokens, measured on `bg` / `surface` / `raised`: `muted` 5.9 / 5.4 / 4.9 (passes for text); `dim` 2.3 / 2.1 / 1.9 (use only for disabled or decorative items); `line` is decorative only. The sheet grab handle uses `dim`: when it becomes a focusable control (see `bottom-sheet.md`), give it 3:1.

13. **When color shows meaning (danger, on/off), add a second cue: text, an icon or a shape.** M3 confirmed.
    > "multiple visual and textual cues like color, shape, text, and motion add clarity."
