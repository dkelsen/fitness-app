# Side sheets

A panel at the side of the screen with extra content or actions. Source: <https://m3.material.io/components/side-sheets/guidelines>.

App component: not built yet. **Unlikely in FitAlly**: side sheets suit tablet and desktop widths, and FitAlly is mobile-first. On a phone, use a bottom sheet (see `bottom-sheet.md`) or a full-screen dialog (see `dialog-and-full-screen-form.md`).

## Rules

1. **When the window is wide (tablet, desktop) and content complements the main page (filters, details), use a standard side sheet that stays open beside the page.** M3 confirmed.
   > "Standard side sheets are supplementary surfaces used mostly in medium to expanded breakpoints, like tablet and desktop."
   > "They remain visible while people interact with primary content."

2. **When a side sheet is needed on a phone, make it modal: it sits over a scrim and must close before the page can be used.** M3 confirmed.
   > "Modal side sheets are preferred in compact breakpoints, like mobile, due to limited screen size."
   > "must be dismissed in order to interact with the underlying content."

3. **When you place a side sheet, put it on the right edge, clear of navigation at the left.** M3 confirmed.
   > "Place side sheets along the edge of the screen, usually on the right side to avoid interference with any navigational components on the left edge."

4. **When a side sheet is open, give it a close (✕) icon button. When it has steps, add a back icon button.** M3 confirmed.
   > "A close icon button is highly recommended, increases accessibility, and makes focused side sheets easier to close."
   > "Side sheets can contain a back icon for navigation"

5. **When a modal side sheet is open, Back closes it with predictive back.** See `back-navigation.md`.

6. **When a side sheet enters, slide it in from its edge.** See `motion-and-transitions.md`.
