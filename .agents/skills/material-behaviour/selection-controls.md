# Selection controls

Pick between a switch, a checkbox, a radio button and a connected button group. Sources: switch <https://m3.material.io/components/switch/guidelines>, checkbox <https://m3.material.io/components/checkbox/guidelines>, radio button <https://m3.material.io/components/radio-button/guidelines>, button groups <https://m3.material.io/components/button-groups/guidelines>, segmented buttons <https://m3.material.io/components/segmented-buttons/guidelines>.

## Which control

1. **When one standalone option is on or off and takes effect at once (a setting), use a switch.** M3 confirmed.
   > "Switches are best used to adjust settings and other standalone options."
   > "The effects of a switch should start immediately, without needing to save."

2. **When the Owner can pick one or more related options from a list, use checkboxes.** M3 confirmed.
   > "Checkboxes should be used instead of switches if multiple, related options can be selected from a list."
   > "Avoid using a switch to select multiple options that require people to save. Switches should be immediate. Use checkboxes instead."

3. **When the Owner picks exactly one of five or fewer options in a list, use radio buttons in a vertical list. When space is short or there are more options, use a select menu** (see `menus-and-selects.md`). M3 confirmed.
   > "Use radio buttons when there are five or fewer options."
   > "Consider using a drop-down menu instead of radio buttons when it's important to save space on a screen."
   > "Radio buttons should be vertically listed and have one option always selected."

4. **When the Owner picks between two to five opposing options or views in a row (such as kg or lb), use a connected button group. Do not build a segmented button.** M3 confirmed.
   > "Connected groups should replace the baseline segmented button, which is no longer recommended."
   > "Opposing options are when only one option in a set can be selected at a time, like a list or map view. Use a connected button group instead."

5. **When there are more than five choices, or the choice filters a list, use chips.** See `chips-and-search.md`. M3 confirmed.
   > "If you have more than five choices, consider using another component, such as chips."

6. **When the control starts an action, use a button, not a switch.** M3 confirmed.
   > "A switch can't replace a button. People expect a call to action to be a button, not a switch."

## Behaviour

7. **When the Owner taps a control's label, toggle or select it too.** The whole row is the target. M3 confirmed.
   > "Users should be able to select either the text label or the checkbox to select an option."
   > "A radio button is successfully selected when a person clicks or taps either the radio button icon or the label."

8. **When a switch or checkbox turns something on or off, apply it at once. When it sits in a form with Save, apply it on Save.** M3 confirmed.
   > "Radio buttons should take effect immediately, unless they're in a dialog or page that needs to be saved"
   > "If used to turn something on or off, the action should be immediately executed."

9. **When a radio group has no answer yet, pre-select one option. When the Owner must be able to opt out, add a "None" option.** M3 confirmed.
   > "Radio buttons should always have one option pre-selected"
   > "To let people opt out of their selection, either provide a Not applicable or No option radio button, or provide a separate way to deselect all radio buttons, like Clear selection."

10. **When a parent checkbox controls child checkboxes, check all children when it is checked, and show it indeterminate when only some are.** M3 confirmed.
    > "If some, but not all, child checkboxes are checked, the parent checkbox becomes an indeterminate checkbox. Checking an indeterminate checkbox checks all child items."

11. **When you label a switch, say what it does when it is on. Keep the text beside it, never inside it.** M3 confirmed.
    > "Switches should always be paired with an inline label describing what the switch controls when selected."

12. **When a connected group is in a toggle state, change the selected button's shape and color. Stretch the group to the width of its surface.** M3 confirmed.
    > "A selected button should change shape from round to square, or square to round."
    > "The connected button group should span the width of the page or surface it's placed on"

    **Our choice:** use M3's segmented button (<https://m3.material.io/components/segmented-buttons/guidelines>) in place of the shape change. A selected segment shows a check mark icon. The quote is not yet checked against the M3 site (see `refresh.md`).

    For our look, the options are connected with square-ish `--radius` outer corners and square inner corners. The selected option fills in `accent` and shows a ✓ before its label, so the choice never shows by colour only.

## Keyboard and targets

13. **When a control has focus, Space toggles a switch or checkbox. Arrow keys move and select inside a radio group; Tab enters the group at the selected radio.** M3 confirmed (accessibility tabs of each page).
    > "Tab moves focus directly to the selected radio button, or the first one if none are selected."

14. **When you size a control, keep its target at least 48 × 48 px.** See `touch-targets-and-accessibility.md`.
