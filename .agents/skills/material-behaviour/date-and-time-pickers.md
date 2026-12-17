# Date and time pickers

Pick a date, a date range or a time of day. Sources: date pickers <https://m3.material.io/components/date-pickers/guidelines>, time pickers <https://m3.material.io/components/time-pickers/guidelines>.

App component: not built yet. Likely rare: Cycles are calendar-free, so a Program never asks for dates. Possible uses: change the date of a logged session in History, or filter History by a date range. A rest time or a duration is not a time of day: use a number field (see `text-and-number-fields.md`).

## Date pickers

1. **When the Owner picks a date on a phone, use a modal date picker in a dialog. On a phone it may fill the screen.** M3 confirmed.
   > "Date pickers can be embedded into: Dialogs on compact breakpoints like mobile"
   > "On compact breakpoints, such as mobile, a full-screen modal date picker is recommended to increase readability and touch target size."

2. **When a date picker shows a calendar, let the Owner switch to typing the date, with an edit or calendar icon.** M3 confirmed.
   > "You can swap between the modal date picker and modal date input using the edit or calendar icon."

3. **When the date may be far in the past or future, start with date input (typing), not the calendar.** M3 confirmed.
   > "Don't use a modal date picker to prompt for dates in the distant past or future, such as a date of birth. In these cases, use a modal input picker or a docked date picker instead."

4. **When the calendar is open, swipe sideways to change month and tap the year to pick a year.** M3 confirmed.
   > "To navigate across months, swipe horizontally"
   > "To access the year picker, tap the year"

5. **When the Owner picks a range, tap the start date, then the end date. Show the days between with a light highlight.** M3 confirmed.
   > "To select a range of dates, tap the start and end dates on the calendar"
   > "start and end dates are selected, while dates in-between appear connected with a subtle highlight."

6. **When the picker shows today, mark today apart from the selected date.** M3 confirmed (anatomy names "Today's date" and "Selected date" as separate parts).

## Time pickers

7. **When any time down to the minute is valid, use a time picker. When only a few preset times are valid, use a button group or a menu.** M3 confirmed.
   > "Only use time pickers when any time can be chosen, down to the minute. If people only need to choose from preset times or intervals, consider using a simpler, smaller component like a button group, menu, or combo box."

8. **When a time picker uses a dial or a scroll wheel, give a keyboard icon button that switches to typed input.** M3 confirmed.
   > "An icon button must be present to toggle from a dial or scroll time picker to an input time picker."

9. **When the device uses a 24-hour clock, show 24-hour time with no AM/PM.** M3 confirmed.
   > "The time picker should auto-adjust to 24-hour time settings, removing the AM and PM buttons"

## Our choices

- **Our choice:** use the browser's `<input type="date">` and `<input type="time">`, styled with our tokens, before building a custom picker. On Android, Chrome opens the system picker, which follows the rules above. Build a custom picker only if a screen needs a range or a look the native input cannot give.
- **Our choice:** a picked date in a form is saved with the form's Save; it is not saved on its own.
