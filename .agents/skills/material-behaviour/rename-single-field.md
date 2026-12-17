# Rename (single field)

Source: dialogs <https://m3.material.io/components/dialogs/guidelines>.

App component: basic dialog. `MessageSheet` serves today; it has no text field yet.

## Rules

1. **When the Owner renames one value (a name), show a basic dialog with one text field, "Cancel" and "Rename".** Unconfirmed in M3: M3 has no rename pattern. M3 allows a field in a basic dialog:
   > Basic dialogs may "Provide and submit other inputs if the dialog is interactive, such as a text field"

   **Our choice:** single-field rename = basic dialog. The confirm is the verb "Rename", at the right (see `dialog-and-full-screen-form.md` rules 5–6).

2. **When an edit has more than one field, use a full-screen dialog.** M3 confirmed (keyboard input). See `dialog-and-full-screen-form.md` rule 2.

3. **When the dialog opens, fill the field with the current name and focus it.** **Our choice.**

4. **When the name is not valid (for example, empty), show the error under the field. Keep "Rename" enabled.** M3 confirmed. See `text-and-number-fields.md`.
