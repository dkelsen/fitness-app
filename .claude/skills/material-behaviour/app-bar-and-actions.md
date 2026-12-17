# App bar and actions

The app bar is the bar that holds a page's title, its navigation button and its page actions. Source: app bars <https://m3.material.io/components/app-bars/guidelines>, toolbars <https://m3.material.io/components/toolbars/guidelines>, menus <https://m3.material.io/components/menus/guidelines>.

App component: `BottomBar` (≡ at the left, then the page title). It sits at the bottom of the page, near the thumb (our look). Page actions in the bar: not built yet.

## Rules

1. **When a page has actions, put one in the app bar, two if you must. The bar action changes or leaves the whole page, such as Save or Edit.** M3 confirmed.
   > "App bars should only have one action, two if necessary. The primary action should alter or exit the entire page, like Send, Save, or Edit."

2. **When a page has many actions, put them in a toolbar. Avoid an overflow menu in the app bar when you can.** M3 confirmed.
   > "If the product has many actions, place those in a toolbar. Avoid placing an overflow menu in the app bar when possible."

3. **When you place the leading button (start of the bar), make it navigation: a back arrow or the ≡ menu.** M3 confirmed (app bars guidelines, leading button).

4. **When an item page has item actions (Delete, Archive, Duplicate), put them in a ⋮ menu, the same on every item page.** M3 confirmed. See `list-swipe-and-item-menu.md` rules 4–6.

5. **When a page has one main create action, use a FAB, not a bar action.** See `fab-and-add.md`.

## App status

The Exercise page shows Delete and Archive as buttons on the page. Per rules 1 and 4 they belong in a ⋮ menu.
