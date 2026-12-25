# Selection controls

Pick between a switch, a checkbox, a radio button and a connected button group. The source page follows each rule.

## Which control

1. **When one standalone option is on or off and takes effect at once (a setting), use a switch.** [switch]

2. **When the user can pick one or more related options from a list, use checkboxes, not switches. Do the same for options that need a save.** [switch] [checkbox]

3. **When the user picks exactly one of five or fewer options in a list, use radio buttons in a vertical list. When space is short or there are more options, use a select menu** (see `menus-and-selects.md`). [radio button]

4. **When the user picks between two to five opposing options or views in a row (such as kg or lb, list or map), use a connected button group. Do not build a segmented button.** Opposing means that only one can be selected at a time. The connected group replaces the segmented button. [button groups] [switch]

5. **When there are more than five choices, or the choice filters a list, use chips.** See `chips-and-search.md`. [segmented buttons]

6. **When the control starts an action, use a button, not a switch.** [switch]

## Behaviour

7. **When the user taps a control's label, toggle or select it too.** The whole row is the target. [checkbox] [radio button]

8. **When a switch, checkbox or radio button changes something, apply it at once. When it sits in a form, dialog or page with Save, apply it on Save.** [checkbox] [radio button]

9. **When a radio group has no answer yet, pre-select one option. When the user must be able to opt out, add a "None" option, or a separate way to deselect all, such as "Clear selection".** [radio button]

10. **When a parent checkbox controls child checkboxes, check all children when it is checked, and show it indeterminate when only some are. A tap on an indeterminate checkbox checks all children.** [checkbox]

11. **When you label a switch, say what it does when it is on. Keep the text beside it, never inside it.** [switch]

12. **When a connected group is in a toggle state, change the selected button's shape (round to square, or square to round) and color. Stretch the group to the width of its page or surface.** [button groups]

## Keyboard and targets

13. **When a control has focus, Space toggles a switch or checkbox. Arrow keys move and select inside a radio group; Tab enters the group at the selected radio, or at the first one if none is selected.** Accessibility tab of each page.

14. **When you size a control, keep its target at least 48 × 48 px.** See `touch-targets-and-accessibility.md`.

[switch]: https://m3.material.io/components/switch/guidelines
[checkbox]: https://m3.material.io/components/checkbox/guidelines
[radio button]: https://m3.material.io/components/radio-button/guidelines
[button groups]: https://m3.material.io/components/button-groups/guidelines
[segmented buttons]: https://m3.material.io/components/segmented-buttons/guidelines
