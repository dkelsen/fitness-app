# Back navigation

Back is the system back gesture or button (Android swipe from the edge, the browser back). Source: gestures <https://m3.material.io/foundations/interaction/gestures>, search <https://m3.material.io/components/search/guidelines>, Android predictive back <https://developer.android.com/design/ui/mobile/guides/patterns/predictive-back>.

App code: `openSheet(name)` and `closeSheet()` in `src/lib/navigation/navigation.ts` put each sheet in the browser history, so Back closes it.

## Rules

1. **When Back is pressed, close the topmost temporary surface first (menu, sheet, dialog, focused search). Leave the page only when none is open. A snackbar does not take Back.** Unconfirmed in M3. **Our choice.**

2. **When a surface supports predictive back, show a preview of the close while the gesture is in progress, so the Owner can still cancel.** M3 confirmed.
   > "Before completing the swipe, the person can decide to continue to the previous view or stay in the current view."

   Surfaces with predictive back: bottom sheet, navigation bar, navigation rail, search bar, side sheet. A bottom sheet "detaches from the left and right edges of the screen to signal it will close."

3. **When search has focus and Back is pressed, clear focus, close suggestions and results, and return the search bar to its first state.** M3 confirmed.
   > "The back icon releases focus, dismisses any suggestions or results, and returns the search bar to its original state."

4. **When a full-screen dialog has unsaved changes and Back is pressed, ask to discard, as for ✕.** See `dialog-and-full-screen-form.md` rule 4.
