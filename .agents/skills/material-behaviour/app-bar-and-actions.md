# App bar and actions

The app bar is the bar at the top of a page. It holds the page's headline, its navigation button and one or two page actions. M3 Expressive renamed "top app bar" to "app bar". A toolbar is a separate bar of page actions. Source: app bars <https://m3.material.io/components/app-bars/guidelines>.

## Which app bar

1. **When you add an app bar, use it for the current page: navigation, the headline, images and one or two essential actions.** It can also hold global controls, such as search or notifications.

2. **When you pick the variant, pick by the headline's weight:**
   - Small: a dense layout, or a page that is scrolled.
   - Medium flexible: a larger headline. It can collapse into a small app bar on scroll.
   - Large flexible: a page that emphasizes its headline.
   - Search app bar: a home page of a product where search is key.

3. **When you need a large headline, use the medium flexible or large flexible app bar. Do not build the baseline medium or large app bar.** The flexible ones are shorter, take more than one line and can hold more kinds of elements.

4. **When you want a centered headline, use the small app bar with centered text. There is no separate center-aligned app bar.**

## Headline and leading button

5. **When you write the headline, name the page, the section or the product. Keep it short and never truncate it. In a small app bar, keep it on one line. In a medium or large flexible app bar, let it wrap to two lines at most.**

6. **When a page has a subtitle, show it under the headline, with the same alignment (leading or centered).**

7. **When you place the leading button (start of the bar), make it navigation: a back arrow to the previous screen, or a menu icon that opens a modal expanded navigation rail.**

## Actions

8. **When a page has actions, put one in the app bar, two if you must. The bar action changes or leaves the whole page, such as Send, Save or Edit.**

9. **When you order the trailing icon buttons, put the most used one first (nearest the headline). Use filled icons where possible.**

10. **When a page has more actions than two, put them in a toolbar. Use an overflow menu (⋮) in the app bar only when no other place works.**

11. **When one bar action needs more emphasis, give that one action a filled or tonal style, and consider a wide icon button. Never give two actions that style.**

12. **When a page has one main create action, use a FAB, not a bar action.** See `fab-and-add.md`.

## Container and scroll

13. **When you draw the bar, span the full window width, use straight corners and the default height. Never make it shorter.**

14. **When the page is at the top, give the bar the page's background color. When the page scrolls under it, fill the bar with a contrasting color. Use no shadow.**

15. **When a medium or large flexible app bar scrolls, collapse it into a small app bar, never into a search app bar. Keep it small until the page is back at the top.**

16. **When the page scrolls, the bar may stay or hide and come back. Keep its actions reachable either way, also with assistive technology.**

## Search app bar

17. **When the user taps a search app bar, open the search view. Write "Search" in its hint text. Give it two trailing icons at most on a phone.** See `chips-and-search.md`.

## Toolbar

Source: <https://m3.material.io/components/toolbars/guidelines>.

18. **When page actions go at the bottom, use a toolbar: docked (full width, global actions that stay the same across pages) or floating (contextual actions for this page). Do not build the bottom app bar.**

19. **When a page shows the navigation bar, show no toolbar. Show the navigation bar on top-level pages and a toolbar on the pages under them that have actions.**

20. **When a toolbar's actions do not fit, put the rest in a menu at its trailing end. Emphasize one action at most.**
