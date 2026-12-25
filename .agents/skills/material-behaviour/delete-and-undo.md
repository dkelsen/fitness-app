# Delete and undo

## Rules

1. **When a delete can be undone in the app, delete at once and show a snackbar "Undo".** The snackbar stays until the user acts on it or closes it (see `snackbar.md`). Unconfirmed in M3: M3 has no rule that picks undo over a confirm, but it shows the pattern "Email archived" with "Undo" (<https://m3.material.io/components/snackbar/guidelines>). **Our choice:** undoable deletes use Undo, not a confirm.

2. **When a delete cannot be undone, or an action is high-risk in another way, ask first in a basic dialog.** The headline names the item ("Delete Holiday photos?"). The text says what is lost. The buttons are "Cancel" and the verb of the action, such as "Delete" (at the right, in the danger color when it destroys data). Source: <https://m3.material.io/components/dialogs/guidelines>.

3. **When an action is reversible, such as Archive, do it at once. Give Undo in a snackbar if the user may want it back.** Follows from rule 1. **Our choice.**

4. **When you place a delete or archive action, put it with the item's other actions (the app bar of the item page, or the trailing menu of its row), never on a FAB.** See `app-bar-and-actions.md` and `list-swipe-and-item-menu.md`. Source: <https://m3.material.io/components/floating-action-button/guidelines>.

5. **When an action is destructive, use the danger color for its button.** **Our choice** (look, from `DESIGN.md`).
