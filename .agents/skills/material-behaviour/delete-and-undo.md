# Delete and undo

Source: dialogs <https://m3.material.io/components/dialogs/guidelines>, snackbar <https://m3.material.io/components/snackbar/guidelines>, FAB <https://m3.material.io/components/floating-action-button/guidelines>.

## Rules

1. **When a delete can be undone in the app, delete at once and show a snackbar "Undo".** The snackbar stays until the Owner acts on it or closes it (see `snackbar.md`). Unconfirmed in M3: M3 has no rule that picks undo over a confirm. M3 shows the pattern:
   > Snackbar DO: "'Email archived' text with an 'Undo' text button"

   **Our choice:** undoable deletes use Undo, not a confirm.

2. **When a delete cannot be undone, ask first in a basic dialog.** The headline names the item ("Delete Bench Press?"). The text says what is lost. The buttons are "Cancel" and "Delete" (danger color, at the right). M3 confirmed.
   > "Commonly used to confirm high-risk actions like deleting progress." (example: "Permanently delete?")

3. **When an action is reversible, such as Archive, do it at once. Give Undo in a snackbar if the Owner may want it back.** Follows from rule 1. **Our choice.**

4. **When you place a delete or archive action, put it with the item's other actions (the app bar of the item page, or the trailing menu of its row), never on a FAB.** M3 confirmed. See `app-bar-and-actions.md` and `list-swipe-and-item-menu.md`.
   > "Avoid using a FAB for minor or destructive actions, such as: Archive or trash."

5. **When an action is destructive, use the `danger` color for its confirm button, its ⋮ menu item and its swipe background. Keep an app bar icon, such as Delete, in the neutral icon colour.** **Our choice** (look, from `DESIGN.md`).
