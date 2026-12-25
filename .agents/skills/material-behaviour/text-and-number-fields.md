# Text and number fields

Source: text fields <https://m3.material.io/components/text-fields/guidelines>. Rule 6 also uses scroll fields (M3 Expressive) <https://m3.material.io/components/scroll-fields/guidelines>.

## Rules

1. **When you add a field, give it a short label that is always visible. A placeholder alone is not a label. Never cut or wrap the label.**

2. **When a field needs a unit or a limit, show it as suffix or prefix text. With a suffix, the input can be right aligned.**

3. **When a field is invalid, replace its supporting text with error text that says how to fix it, so the content below does not move. Give the error `role="alert"`.**

4. **When a field is required, mark it clearly. When most fields in a form are required, mark the optional ones instead, in supporting text.**

5. **When you check a field, check it on Save and show all errors at once.** Unconfirmed in M3 (validation timing). **Our choice**, matching the dialogs rule on inline errors (`dialog-and-full-screen-form.md` rule 8).

6. **When a field takes a number (a weight, a count), make it a text field with the numeric keyboard (`inputmode="decimal"` or `"numeric"`) and a unit suffix. You may put − and + buttons beside it as a shortcut, never as the only way to enter a value.** Unconfirmed in M3: M3 has no stepper. **Our choice.** The M3 Expressive scroll field is for numbers and units and must offer keyboard entry; for precise entry, M3 says to use another component, such as a text field.

7. **When you style fields, use filled fields by default and one style per form. Use outlined fields only where filled ones lack contrast.**

8. **When a field has a length limit, show a character or word counter.**
