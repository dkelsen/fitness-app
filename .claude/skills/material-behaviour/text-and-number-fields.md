# Text and number fields

Source: text fields <https://m3.material.io/components/text-fields/guidelines>, scroll fields (M3 Expressive) <https://m3.material.io/components/scroll-fields/guidelines>.

App component: not built yet (fields are page markup today).

## Rules

1. **When you add a field, give it a visible label. A placeholder alone is not a label.** M3 confirmed (text fields guidelines: every field has a label).

2. **When a field needs a unit or a limit, show it as suffix or prefix text. With a suffix, the input can be right aligned.** M3 confirmed.
   > "Use prefix and suffix text to show entry limits and what kind of information is required. Input text can be right aligned when using a suffix."

3. **When a field is invalid, replace its supporting text with error text that says how to fix it. Give the error `role="alert"`.** M3 confirmed.
   > "Replace supporting text with error text when a text field is invalid. This maintains layout height without pushing content down."

4. **When a field is required, mark it clearly.** M3 confirmed (text fields guidelines, required fields).

5. **When you check a field, check it on Save and show all errors at once.** Unconfirmed in M3 (validation timing). **Our choice**, matching the dialogs rule on inline errors (`dialog-and-full-screen-form.md` rule 8).

6. **When a field takes a number (weight, reps), make it a text field with the numeric keyboard (`inputmode="decimal"` or `"numeric"`) and a unit suffix. You may put − and + buttons beside it as a shortcut, never as the only way to enter a value.** Unconfirmed in M3: M3 has no stepper. The M3 Expressive scroll field is for numbers and units and must offer keyboard entry; for precise values M3 says:
   > "use a different component for precise entry, like a text field."

   **Our choice:** tappable numeric text field plus optional −/+ buttons (the Owner likes them).
