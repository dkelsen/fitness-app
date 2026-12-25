# Sliders

Pick a value along a track. Source: <https://m3.material.io/components/sliders/guidelines>.

Rare where a value needs an exact number, such as a weight or a count: use a number field for it (see `text-and-number-fields.md`). A slider may suit a rough scale, such as an effort rating, or a setting such as a sound volume.

## Rules

1. **When the user adjusts a value where the exact number matters less than the feel (volume, brightness, intensity), use a slider. When the exact number matters, use a number field.** The second part is **Our choice**.

2. **When a slider moves, apply the change at once, while the user drags.**

3. **When you pick a slider type: standard starts at zero; centered has zero or the default in the middle; range picks a minimum and a maximum.**

4. **When a slider has a few valid values, show stop indicators and snap the handle to the nearest one. Keep the stops few.**

5. **When the handle is pressed or dragged, show its value in a label. The label is not required when the value already shows elsewhere.**

6. **When a text field shows the slider's value, keep the two in sync and put the field next in the tab order.** This also gives a way to set the value without a drag.

7. **When the slider has focus, arrow keys move the value by one step (one value or one stop indicator).**

8. **When the user taps the track, move the handle there.** This is the single-pointer alternative to a drag. Unconfirmed in M3 text. **Our choice** (native `<input type="range">` does this).

9. **When a slider is a range slider, keep it horizontal.**

## Our choice

Start from a native `<input type="range">` styled with our tokens (accent color for the active track, divider color for the inactive track). It gives keyboard and screen reader support.
