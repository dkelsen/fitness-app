# Snackbar

A snackbar is a short message at the bottom of the screen about something the app just did. Source: <https://m3.material.io/components/snackbar/guidelines>.

## Rules

1. **When a new message comes, replace the current snackbar. Show only one.** M3 confirmed.
   > "Only one snackbar may be displayed at a time."
   > Updated info "can immediately replace an outdated snackbar."

2. **When a snackbar has an action, give it one text-button action only, such as "Undo". Add no "Dismiss" action.** M3 confirmed.
   > "A snackbar can contain a single action."
   > "A dismiss action is unnecessary, as snackbar disappears on their own by default"

3. **When a snackbar has no action, close it after 4 s (short) to 10 s (long).** M3 confirmed for the range; the times come from Jetpack Compose (`SnackbarHost.kt`: Short 4000 ms, Long 10000 ms).

4. **When a snackbar has an action, keep it until the Owner acts on it or closes it.** M3 confirmed.
   > "Snackbars with actions should remain on the screen until the user takes an action on the snackbar, or dismisses it."

5. **When a snackbar shows a core task, give another way to do it too.** M3 confirmed.
   > "Snackbars shouldn't be the only way to access a core use case."

6. **When you place a snackbar, put it above the FAB and the navigation bar, clear of often-used buttons. Span the full width only when the page has no persistent navigation.** M3 confirmed.
   > "Snackbars should appear above FABs."
   > "Avoid placing a snackbar in front of frequently used touch targets or navigation."
   > "Snackbars can span the entire width of the screen only when a UI does not use persistent navigation components."

7. **When a snackbar shows, announce it politely (`aria-live="polite"`) and keep focus where it is. Esc closes it when it has focus.** M3 confirmed.
   > "When a snackbar appears, announce the message but don't move focus."
   > "Esc Dismisses the snackbar when in focus"

8. **When the Owner swipes a snackbar sideways, close it.** Unconfirmed on the M3 site. MDC-Android `Snackbar.md` says it "can also be swiped off the screen". **Our choice:** allow the swipe.

9. **When you write a snackbar, use one or two lines of plain text. Use no icon, no link and no styled text.** M3 confirmed.
   > "In compact breakpoints, the text label can contain up to two lines of text."
   > "Avoid adding icons to snackbars."
   > "Avoid using stylized text or inline links in snackbars"

10. **When a snackbar closes by itself on the web, also show the result near the control that caused it.** M3 confirmed.
    > "Information in auto-dismissing snackbars must also be communicated using another accessible method inline or near the action that triggered the snackbar."

11. **When a snackbar appears or leaves, move nothing else with it, not even the FAB.** M3 confirmed.
    > "Don't animate other components along with snackbar animations, such as the floating action button"
