# Rename (single field)

Source: dialogs <https://m3.material.io/components/dialogs/guidelines>.

## Rules

1. **When the user renames one value (a name), show a basic dialog with one text field, "Cancel" and "Rename".** Unconfirmed in M3: M3 has no rename pattern, but it allows a text field in a basic dialog. **Our choice:** single-field rename = basic dialog. The confirm is the verb "Rename", at the right (see `dialog-and-full-screen-form.md` rules 5–6).

2. **When an edit has more than one field, use a full-screen dialog.** See `dialog-and-full-screen-form.md` rule 2.

3. **When the dialog opens, fill the field with the current name and focus it.** **Our choice.**

4. **When the name is not valid (for example, empty), show the error under the field. Keep "Rename" enabled.** See `text-and-number-fields.md`.
