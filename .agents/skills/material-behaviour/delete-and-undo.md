# Delete and undo

Source: dialogs <https://m3.material.io/components/dialogs/guidelines>, snackbar <https://m3.material.io/components/snackbar/guidelines>, FAB <https://m3.material.io/components/floating-action-button/guidelines>.

App components: `MessageSheet` for a confirm (add the class `danger` to the delete button). Snackbar: not built yet.

## Rules

1. **When a delete can be undone in the app, delete at once and show a snackbar "Undo".** The snackbar stays until the Owner acts on it or closes it (see `snackbar.md`). Unconfirmed in M3: M3 has no rule that picks undo over a confirm. M3 shows the pattern:
   > Snackbar DO: "'Email archived' text with an 'Undo' text button"

   **Our choice:** undoable deletes use Undo, not a confirm.

2. **When a delete cannot be undone, ask first in a basic dialog.** The headline names the item ("Delete Bench Press?"). The text says what is lost. The buttons are "Cancel" and "Delete" (danger color, at the right). M3 confirmed.
   > "Commonly used to confirm high-risk actions like deleting progress." (example: "Permanently delete?")

3. **When an action is reversible, such as Archive or Restore, do it at once. Give Undo in a snackbar if the Owner may want it back.** Follows from rule 1. **Our choice.**

4. **When you place a delete or archive action, put it in the item's ⋮ menu (see `list-swipe-and-item-menu.md`), never on a FAB.** M3 confirmed.
   > "Avoid using a FAB for minor or destructive actions, such as: Archive or trash."

5. **When an action is destructive, use the `danger` color for its button.** **Our choice** (look, from `DESIGN.md`).

## App status

No snackbar or Undo exists. The Exercise page deletes after a `MessageSheet` confirm.
