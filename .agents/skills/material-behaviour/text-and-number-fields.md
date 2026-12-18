# Text and number fields

Source: text fields <https://m3.material.io/components/text-fields/guidelines>, scroll fields (M3 Expressive) <https://m3.material.io/components/scroll-fields/guidelines>.

## Rules

1. **When you add a field, give it a short label that is always visible. A placeholder alone is not a label. Never cut or wrap the label.** M3 confirmed.
   > "Text fields need label text to inform people what information is requested. Don't truncate label text or wrap it to multiple lines."
   > "Label text should always be visible."

2. **When a field needs a unit or a limit, show it as suffix or prefix text. With a suffix, the input can be right aligned.** M3 confirmed.
   > "Use prefix and suffix text to show entry limits and what kind of information is required. Input text can be right aligned when using a suffix."

3. **When a field is invalid, replace its supporting text with error text that says how to fix it. Give the error `role="alert"`.** M3 confirmed.
   > "Replace supporting text with error text when a text field is invalid. This maintains layout height without pushing content down."

4. **When a field is required, mark it clearly. When most fields in a form are required, mark the optional ones instead, in supporting text.** M3 confirmed.
   > "All required fields must be clearly identified."
   > "When most text fields in a form are required, indicate optional fields using supporting text"

5. **When you check a field, check it on Save and show all errors at once.** Unconfirmed in M3 (validation timing). **Our choice**, matching the dialogs rule on inline errors (`dialog-and-full-screen-form.md` rule 8).

6. **When a field takes a number (weight, reps), make it a text field with the numeric keyboard (`inputmode="decimal"` or `"numeric"`) and a unit suffix. You may put − and + buttons beside it as a shortcut, never as the only way to enter a value.** Unconfirmed in M3: M3 has no stepper. The M3 Expressive scroll field is for numbers and units and must offer keyboard entry; for precise values M3 says:
   > "use a different component for precise entry, like a text field."

   **Our choice:** tappable numeric text field plus optional −/+ buttons (the Owner likes them).

7. **When you style fields, use filled fields by default and one style per form. Use outlined fields only where filled ones lack contrast.** M3 confirmed.
   > "Filled text fields should be used by default. Only use outlined text fields when filled text fields have low contrast. Use only one kind of text field variant per form."

8. **When a field has a length limit, show a character counter.** M3 confirmed.
   > "Use character or word counters when text fields have length limits."
