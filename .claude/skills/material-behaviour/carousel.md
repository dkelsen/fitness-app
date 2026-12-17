# Carousel

A row of items that scrolls sideways. Source: <https://m3.material.io/components/carousel/guidelines>.

App component: not built yet. **Unlikely in FitAlly**: carousels suit visual items such as photos, and our lists are text and numbers. Use a vertical list unless a screen has large visual items.

## Rules

1. **When items are mainly visual, use a carousel. When items are mainly text, use a list.** M3 confirmed.
   > "Carousels display a scrollable list of items. Carousel items emphasize visuals, but can also contain brief text that adapts to the item size."

2. **When you pick a layout, use multi-browse for many visual items, uncontained for text-heavy items, hero to spotlight one item, full-screen for immersive feeds.** M3 confirmed.
   > "Uncontained: Highly-customized or text-heavy carousels, stacked imaged and text, traditional carousel behavior"

3. **When a carousel sits on a page that scrolls vertically, add a "Show all" button below it that opens a vertical list of all items.** M3 confirmed.
   > "On vertically-scrolling pages, carousels require an accessible way to view all the items without horizontally scrolling."
   > "Material recommends adding a Show all button below the carousel, which opens a dedicated vertically-scrolling page of all carousel items."

4. **When the layout is multi-browse, hero or full-screen, snap items into place on scroll.** M3 confirmed.
   > "Snap-scrolling: Scrolled items snap to the carousel's layout. Recommended for multi-browse, hero, and full-screen layouts"

5. **When a phone shows a multi-browse carousel with text, show three items at most.** M3 confirmed.
   > "At compact breakpoints, only show up to three carousel items if they have text."

6. **When the Owner taps an item, give touch feedback and open it.** M3 confirmed.
   > "Tapping on a carousel item changes the shape slightly, and creates a touch ripple for interaction feedback."

7. **When items move sideways between peers, use the lateral transition.** See `motion-and-transitions.md`.
