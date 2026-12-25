# Date and time pickers

Pick a date, a date range or a time of day.

Rare in an app with little use for a calendar: `DESIGN.md` names the app's uses. A duration is not a time of day: use a number field (see `text-and-number-fields.md`).

## Date pickers

Source: <https://m3.material.io/components/date-pickers/guidelines>.

1. **When the user picks a date on a phone, use a modal date picker in a dialog.** M3 recommends full screen on a phone, for larger text and targets.

2. **When a date picker shows a calendar, let the user switch to typing the date, with an edit or calendar icon.**

3. **When the date may be far in the past or future (such as a date of birth), start with date input (typing) or a docked date picker, not the modal calendar.**

4. **When the calendar is open, swipe sideways to change month and tap the year to pick a year.**

5. **When the user picks a range, tap the start date, then the end date. Show the days between with a light highlight that connects them.**

6. **When the picker shows today, mark today apart from the selected date.**

## Time pickers

Source: <https://m3.material.io/components/time-pickers/guidelines>.

7. **When any time down to the minute is valid, use a time picker. When only preset times or intervals are valid, use a button group, a menu or a combo box.**

8. **When a time picker uses a dial or a scroll wheel, give a keyboard icon button that switches to typed input.**

9. **When the device uses a 24-hour clock, show 24-hour time with no AM/PM.**

## Our choices

- **Our choice:** use the browser's `<input type="date">` and `<input type="time">`, styled with our tokens, before building a custom picker. On Android, Chrome opens the system picker, which follows the rules above. Build a custom picker only if a screen needs a range or a look the native input cannot give.
- **Our choice:** a picked date in a form is saved with the form's Save; it is not saved on its own.
