# Snackbar

A snackbar is a short message at the bottom of the screen about something the app just did. Source: <https://m3.material.io/components/snackbar/guidelines>.

## Rules

1. **When a new message comes, replace the current snackbar at once. Show only one.**

2. **When a snackbar has an action, give it one text-button action only, such as "Undo". Add no "Dismiss" action.**

3. **When a snackbar has no action, close it after 4 s (short) to 10 s (long).** M3 gives the range; the times come from Jetpack Compose (`SnackbarHost.kt`: Short 4000 ms, Long 10000 ms).

4. **When a snackbar has an action, keep it until the user acts on it or closes it.**

5. **When a snackbar shows a core task, give another way to do it too.**

6. **When you place a snackbar, put it above the FAB and the navigation bar, clear of often-used buttons. Span the full width only when the page has no persistent navigation.**

7. **When a snackbar shows, announce it politely (`aria-live="polite"`) and keep focus where it is. Esc closes it when it has focus.**

8. **When the user swipes a snackbar sideways, close it.** Unconfirmed on the M3 site. MDC-Android `Snackbar.md` says that a swipe can close it. **Our choice:** allow the swipe.

9. **When you write a snackbar, use one or two lines of plain text. Use no icon, no link and no styled text.**

10. **When a snackbar closes by itself on the web, also show the result in another accessible way, inline or near the control that caused it.**

11. **When a snackbar appears or leaves, move nothing else with it, not even the FAB.**
