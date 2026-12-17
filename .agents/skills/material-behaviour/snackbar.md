# Snackbar

A snackbar is a short message at the bottom of the screen about something the app just did. Source: <https://m3.material.io/components/snackbar/guidelines>.

App component: not built yet.

## Rules

1. **When a new message comes, replace the current snackbar. Show only one.** M3 confirmed.
   > "Only one snackbar may be displayed at a time."
   > Updated info "can immediately replace an outdated snackbar."

2. **When a snackbar has an action, give it one action only, such as "Undo".** M3 confirmed.
   > "A snackbar can contain a single action."

3. **When a snackbar has no action, close it after 4 s (short) to 10 s (long).** M3 confirmed for the range; the times come from Jetpack Compose (`SnackbarHost.kt`: Short 4000 ms, Long 10000 ms).

4. **When a snackbar has an action, keep it until the Owner acts on it or closes it.** M3 confirmed.
   > "Snackbars with actions should remain on the screen until the user takes an action on the snackbar, or dismisses it."

5. **When a snackbar shows a core task, give another way to do it too.** M3 confirmed.
   > "Snackbars shouldn't be the only way to access a core use case."

6. **When you place a snackbar, put it above the FAB and the bottom bar, clear of often-used buttons. Span the full width only when the page has no persistent navigation.** M3 confirmed.
   > "Snackbars should appear above FABs."
   > "Avoid placing a snackbar in front of frequently used touch targets or navigation."
   > "Snackbars can span the entire width of the screen only when a UI does not use persistent navigation components."

7. **When a snackbar shows, announce it politely (`aria-live="polite"`) and keep focus where it is. Esc closes it when it has focus.** M3 confirmed (snackbar accessibility).

8. **When the Owner swipes a snackbar sideways, close it.** Unconfirmed on the M3 site. MDC-Android `Snackbar.md` says it "can also be swiped off the screen". **Our choice:** allow the swipe.
