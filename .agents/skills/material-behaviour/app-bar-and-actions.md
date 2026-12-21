# App bar and actions

The app bar is the bar at the top of a page. It holds the page's headline, its navigation button and one or two page actions. M3 Expressive renamed "top app bar" to "app bar". A toolbar is a separate bar of page actions. Source: app bars <https://m3.material.io/components/app-bars/guidelines>, toolbars <https://m3.material.io/components/toolbars/guidelines>.

## Which app bar

1. **When you add an app bar, use it for the current page: navigation, the headline and one or two essential actions.** M3 confirmed.
   > "Use an app bar to provide content and actions related to the current page, such as page navigation actions, headlines, images, and 1–2 essential actions. The information and actions in the app bar should be contextual and specific to a page, but can also include global product controls, such as search or notifications."

2. **When you pick the variant, pick by the headline's weight: small, medium flexible, large flexible, or search app bar.** M3 confirmed.
   > "Search app bar Use on home pages when search is key to the product. Small Use in dense layouts or when a page is scrolled. Medium flexible Use to display a larger headline. It can collapse into a small app bar on scroll. Large flexible Use to emphasize the headline of the page."

3. **When you need a large headline, use the medium flexible or large flexible app bar. Do not build the baseline medium or large app bar.** M3 confirmed.
   > "Medium and large app bars are no longer recommended"
   > "The baseline M3 medium and large app bars are no longer recommended in M3 Expressive, and should be replaced with medium flexible and large flexible app bars, which are similar visually, but have multi-line support, a shorter height, and can contain a wide variety of elements"

4. **When you want a centered headline, use the small app bar with centered text. There is no separate center-aligned app bar.** M3 confirmed.
   > Center-aligned: "Merged into small. Use centered-text configuration."
   > "Headlines can be aligned to the leading edge or centered."

## Headline and leading button

5. **When you write the headline, name the page, the section or the product. Keep it short and never truncate it. In a small app bar, keep it on one line. In a medium or large flexible app bar, let it wrap to two lines at most.** M3 confirmed.
   > "The headline can describe: The current page The current section The product Headline text should be brief enough to easily fit in the app bar. In medium flexible and large flexible app bars, the headline can wrap to a second line. Don't truncate the headline text."
   > "Don't wrap text in a small app bar"

6. **When a page has a subtitle, show it under the headline, with the same alignment.** M3 confirmed.
   > "Subtitles can add additional context to a page. These can be leading-aligned or center-aligned with the headline text."

7. **When you place the leading button (start of the bar), make it navigation: a back arrow to the previous screen, or a menu icon that opens a modal expanded navigation rail.** M3 confirmed.
   > "The leading button should be used for navigating the product. It typically is one of the following: A menu icon, which opens a modal expanded navigation rail A back arrow, which returns to the previous screen"

## Actions

8. **When a page has actions, put one in the app bar, two if you must. The bar action changes or leaves the whole page, such as Save or Edit.** M3 confirmed.
   > "App bars should only have one action, two if necessary. The primary action should alter or exit the entire page, like Send, Save, or Edit."

9. **When you order the trailing icon buttons, put the most used one first (nearest the headline). Use filled icons.** M3 confirmed.
   > "Place most-used actions closest to the leading edge."
   > "Use filled icons when possible for the best visibility."

   Our look: outline icons, not filled ones, by the Owner's choice. This App rule replaces "Use filled icons" (see `DESIGN.md`, "Do's and Don'ts").

10. **When a page has more actions than two, put them in a toolbar. Use an overflow menu (⋮) in the app bar only when no other place works.** M3 confirmed.
    > "If the product has many actions, place those in a toolbar. Avoid placing an overflow menu in the app bar when possible."
    > "Avoid using these buttons to open a menu with more actions. If more actions are needed, place them in a toolbar instead."

11. **When one bar action needs more emphasis, give that one action a filled or tonal style. Never give two actions that style.** M3 confirmed.
    > "To boost visibility of a primary action, change the style of the icon button to filled or tonal, and consider using a wide icon button. Avoid using multiple filled or tonal buttons."

12. **When a page has one main create action, use a FAB, not a bar action.** See `fab-and-add.md`.

## Container and scroll

13. **When you draw the bar, span the full window width, use straight corners and the default height. Never make it shorter.** M3 confirmed.
    > "Always use the default height of the app bar, and make it span the full width of the window."
    > "Don't use curved shapes."

14. **When the page is at the top, give the bar the page's background color. When the page scrolls under it, fill the bar with a contrasting color. Use no shadow.** M3 confirmed.
    > "App bars should initially be the same color as the background, then fill with a contrasting color on scroll to provide visual separation from the background."
    > "On scroll: No drop shadow, instead a color fill creates separation from content"

15. **When a medium or large flexible app bar scrolls, collapse it into a small app bar. Keep it small until the page is back at the top.** M3 confirmed.
    > "When scrolled, medium flexible and large flexible app bars can transform into small app bars. They should remain small until the page is scrolled back to the top. Don't transform app bars into a search app bar."

16. **When the page scrolls, the bar may stay or hide and come back. Keep its actions reachable either way.** M3 confirmed.
    > "The app bar can remain on a page at all times, or can hide and reappear when scrolling."
    > Assistive technology users should be able to "Maintain access to app bar actions when the content is scrolled"

## Search app bar

17. **When the Owner taps a search app bar, open the search view. Write "Search" in its hint text. Give it two trailing icons at most on a phone.** M3 confirmed. See `chips-and-search.md`.
    > "Selecting the search bar should open the search view component."
    > "Search bars should always include the word Search."
    > "search app bars can have up to two trailing icons on mobile."

## Toolbar

18. **When page actions go at the bottom, use a toolbar: docked (full width, global actions) or floating (contextual actions for this page). Do not build the bottom app bar.** M3 confirmed.
    > "The bottom app bar is no longer recommended and should be replaced with the docked toolbar"
    > "Docked toolbar Spans the full width of the window. It's best used for global actions that remain the same across multiple pages. Floating toolbar Floats above the body content. It's best used for contextual actions relevant to the body content or the specific page."

19. **When a page shows the navigation bar, show no toolbar. Show the navigation bar on top-level pages and a toolbar on the pages under them that have actions.** M3 confirmed.
    > "The toolbar and navigation bar are both placed at the bottom of the window, so should not be shown at the same time. Show the navigation bar on primary pages, and toolbars on subsequent pages with actions."

20. **When a toolbar's actions do not fit, put the rest in a menu at its trailing end. Emphasize one action at most.** M3 confirmed.
    > "When actions don't fit in a toolbar, add a menu."
    > "Avoid emphasizing more than one action at a time."
