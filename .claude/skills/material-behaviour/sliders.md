# Sliders

Pick a value along a track. Source: <https://m3.material.io/components/sliders/guidelines>.

App component: not built yet. Likely rare: weights, reps and sets need exact numbers, so use a number field for them (see `text-and-number-fields.md`). A slider may suit a rough scale, such as an effort rating, or a setting such as a sound volume.

## Rules

1. **When the Owner adjusts a value where the exact number matters less than the feel (volume, intensity), use a slider. When the exact number matters, use a number field.** M3 confirmed for the first part; the second is **Our choice**.
   > "Sliders are used to select values along a track. They're ideal for adjusting settings such as volume and brightness"

2. **When a slider moves, apply the change at once, while the Owner drags.** M3 confirmed.
   > "Changes made with sliders must take effect immediately, so people can understand the effects of their selection as they're moving the slider."

3. **When you pick a slider type: standard starts at zero; centered has zero or the default in the middle; range picks a minimum and a maximum.** M3 confirmed.
   > "Range sliders select two values on one slider to create a range. Use this when defining a minimum and maximum value."

4. **When a slider has a few valid values, show stop indicators and snap the handle to the nearest one. Keep the stops few.** M3 confirmed.
   > "The slider handle snaps to the closest stop."
   > "Avoid having too many stop indicators on a slider, because it can become visually crowded and difficult to adjust the value."

5. **When the handle is pressed or dragged, show its value in a label. Hide the label when the value already shows elsewhere.** M3 confirmed.
   > "A value appears when interacting with the corresponding handle."
   > "If the value is shown elsewhere, the indicator is not required."

6. **When a text field shows the slider's value, keep the two in sync and put the field next in the tab order.** This also gives a way to set the value without a drag. M3 confirmed.
   > "the slider and value in this text field should automatically update to match each other. Make sure people can tab to the text field directly after the slider."

7. **When the slider has focus, arrow keys move the value by one step.** M3 confirmed.
   > "Arrows: Selected value increases or decreases by one value or stop indicator"

8. **When the Owner taps the track, move the handle there.** This is the single-pointer alternative to a drag. Unconfirmed in M3 text. **Our choice** (native `<input type="range">` does this).

9. **When a slider is a range slider, keep it horizontal.** M3 confirmed.
   > "Avoid using range sliders vertically, as this can add too much cognitive load."

## Our choice

Start from a native `<input type="range">` styled with our tokens (`accent` active track, `line` inactive track). It gives keyboard and screen reader support.
