---
version: alpha
name: FitAlly
description: A dark, mobile-first, local-first workout tracker (a PWA built with SvelteKit and Svelte 5).
colors:
  primary: '#c6f432'
  bg: '#0e0f11'
  surface: '#17191d'
  raised: '#1f2227'
  surface-container: '#1b1d22'
  ink: '#ededed'
  muted: '#8b8f98'
  dim: '#4a4e57'
  line: '#2a2d33'
  accent: '#c6f432'
  accent-ink: '#0e0f11'
  danger: '#ff5d5d'
  scrim: '#000000aa'
typography:
  display:
    fontFamily: Space Grotesk
    fontSize: 34px
    fontWeight: 700
    lineHeight: 39px
    letterSpacing: -0.03em
  headline:
    fontFamily: Space Grotesk
    fontSize: 28px
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: -0.01em
  app-bar-title:
    fontFamily: Space Grotesk
    fontSize: 22px
    fontWeight: 700
    lineHeight: 1.2
  card-title:
    fontFamily: Space Grotesk
    fontSize: 20px
    fontWeight: 700
  list-headline:
    fontFamily: Space Grotesk
    fontSize: 17px
    fontWeight: 500
  body:
    fontFamily: Space Grotesk
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.4
  button:
    fontFamily: Space Grotesk
    fontSize: 16px
    fontWeight: 500
  button-small:
    fontFamily: Space Grotesk
    fontSize: 14px
    fontWeight: 500
  label:
    fontFamily: JetBrains Mono
    fontSize: 12px
    letterSpacing: 0.1em
rounded:
  md: 6px
  sheet: 12px
spacing:
  xs: 8px
  sm: 12px
  md: 20px
  lg: 28px
motion:
  sheet-enter:
    duration: 500ms
    delay: 0ms
    timingFunction: cubic-bezier(0.27, 1.06, 0.18, 1)
  full-screen-enter:
    duration: 750ms
    delay: 0ms
    timingFunction: cubic-bezier(0.27, 1.06, 0.18, 1)
  exit:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 0.8, 0.15)
  fade:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.34, 0.8, 0.34, 1)
  search-enter:
    duration: 350ms
    delay: 0ms
    timingFunction: cubic-bezier(0.27, 1.06, 0.18, 1)
  reduced:
    duration: 150ms
    delay: 0ms
    timingFunction: linear
components:
  page:
    backgroundColor: '{colors.bg}'
    textColor: '{colors.ink}'
    typography: '{typography.body}'
  divider:
    backgroundColor: '{colors.line}'
    height: 1px
  button-primary:
    backgroundColor: '{colors.accent}'
    textColor: '{colors.accent-ink}'
    typography: '{typography.button}'
    rounded: '{rounded.md}'
    padding: 14px
  button-secondary:
    textColor: '{colors.ink}'
    typography: '{typography.button}'
    rounded: '{rounded.md}'
    padding: 14px
  button-danger:
    textColor: '{colors.danger}'
    typography: '{typography.button}'
    rounded: '{rounded.md}'
    padding: 14px
  message-button:
    textColor: '{colors.ink}'
    typography: '{typography.button-small}'
    rounded: '{rounded.md}'
    padding: 10px 14px
  sheet:
    backgroundColor: '{colors.raised}'
    rounded: '{rounded.sheet}'
    padding: 10px 20px 24px
  sheet-scrim:
    backgroundColor: '{colors.scrim}'
  dialog:
    backgroundColor: '{colors.raised}'
    rounded: '{rounded.sheet}'
    padding: 24px 24px 16px
  dialog-button:
    textColor: '{colors.accent}'
    typography: '{typography.button-small}'
    rounded: '{rounded.md}'
    padding: 0 12px
  sheet-grab:
    backgroundColor: '{colors.muted}'
    rounded: 2px
    width: 40px
    height: 4px
  top-app-bar:
    backgroundColor: '{colors.bg}'
    textColor: '{colors.ink}'
    typography: '{typography.app-bar-title}'
    height: 64px
    padding: 0 4px
  top-app-bar-scrolled:
    backgroundColor: '{colors.surface-container}'
    textColor: '{colors.ink}'
  selection-control:
    textColor: '{colors.muted}'
    rounded: 4px
    size: 20px
  selection-control-on:
    backgroundColor: '{colors.accent}'
    textColor: '{colors.accent-ink}'
  nav-bar:
    backgroundColor: '{colors.bg}'
    textColor: '{colors.muted}'
    height: 76px
  nav-bar-active:
    backgroundColor: '{colors.raised}'
    textColor: '{colors.accent}'
    rounded: 16px
  snackbar:
    backgroundColor: '{colors.raised}'
    textColor: '{colors.ink}'
    rounded: '{rounded.md}'
  menu:
    backgroundColor: '{colors.raised}'
    textColor: '{colors.ink}'
    rounded: '{rounded.md}'
  menu-item-disabled:
    textColor: '{colors.dim}'
  search-bar:
    backgroundColor: '{colors.raised}'
    textColor: '{colors.muted}'
    rounded: 28px
    height: 56px
    padding: 0 16px
  search-view:
    backgroundColor: '{colors.bg}'
    textColor: '{colors.ink}'
  fab:
    backgroundColor: '{colors.accent}'
    textColor: '{colors.accent-ink}'
    rounded: 16px
    size: 56px
  empty-card:
    textColor: '{colors.muted}'
    typography: '{typography.card-title}'
    rounded: '{rounded.md}'
    padding: 28px 20px
---

# FitAlly design

The look of FitAlly and the rules for how it behaves. The front matter tokens copy `src/lib/styles/tokens.css`, `src/lib/styles/global.css` and the shared components; if they differ, the code is correct and this file must change. Domain terms (Program, Workout Day, Exercise, Prescription, Superset, Cycle, Archived) mean what `GLOSSARY.md` says.

Behaviour follows Material 3 (M3) strictly: read the `material-behaviour` skill (`.agents/skills/material-behaviour/`; file names below are in that folder). The look (colours, type, shapes, tokens) is our own, built in our own components, with no component library. A rule marked **App rule** differs from or adds to M3 by the Owner's choice; keep it.

## Overview

A workout tracker for one Owner, on a phone, often mid-workout. Dark only. Grey text on near-black, one lime `accent` for the main action, `danger` red only for destructive actions. Numbers and small labels use a monospace font so that columns of weights and reps line up.

## Colors

Use the custom properties (`var(--accent)`). Hard-code no colour.

| Token               | Use                                                                            |
| ------------------- | ------------------------------------------------------------------------------ |
| `primary`           | Brand key colour for design tools; same lime as `accent`. Code: `--accent`.    |
| `bg`                | Page background, and the top app bar at the top of the page.                   |
| `surface`           | Cards and rows on the page.                                                    |
| `surface-container` | The top app bar once the page scrolls under it.                                |
| `raised`            | Sheets, dialogs, menus, the snackbar and the search bar.                       |
| `ink`               | Main text.                                                                     |
| `muted`             | Secondary text, labels, lead lines, the sheet drag handle (4.9:1 on `raised`). |
| `dim`               | Disabled or Archived items. Never for text or a control that must be seen.     |
| `line`              | Borders and dividers (the `divider` component: a 1px line).                    |
| `accent`            | The one main action on a screen.                                               |
| `accent-ink`        | Text on an `accent` background.                                                |
| `danger`            | Destructive actions and the red `Dot`.                                         |
| `scrim`             | The dimmed page behind a sheet or dialog.                                      |

## Typography

- Space Grotesk (`--font-ui`) for all text.
- JetBrains Mono (`--font-num`) for numbers and small uppercase labels (the `.label` class).
- One title per page, the `TopAppBar` `h1`: `app-bar-title` (22px) in a small app bar, `headline` (28px, up to two lines) in a medium flexible app bar. A `.lead` line in `muted` may follow it at the top of the content with a fact about the page, such as a count.

## Layout

- Mobile first: one hand, phone upright.
- Edge to edge: `app.html` sets `viewport-fit=cover`. The `TopAppBar` adds `--safe-top`; the `NavBar` adds `--safe-bottom`; full-screen surfaces add the safe areas they touch.
- Page sides 20px (`md`). Between sections 28px (`lg`). Between items in a row or stack 8px or 12px (`xs`, `sm`).
- The shell's sizes are CSS variables in `global.css`: `--nav-height`, `--top-bar-height`, `--page-margin`, `--fab-room` and `--safe-top`, `--safe-bottom`, `--safe-left`, `--safe-right`. Place anything from them, never from a fixed number.
- A sub-page's search bar sits at the top of its content, right under the top app bar.
- A page's one create action is a FAB at the lower right, 16px above the `NavBar`. Other main actions go near the bottom, where the thumb is.

## Shell

- `AppShell` (the root layout) holds the scrolling page area (`#page-scroll`), the `Snackbar` and the `NavBar`.
- Each page renders one `Scaffold`: `title`, optional `subtitle`, `back` on a sub-page, `actions` for the bar, `search` for a search app bar, `fab` for the page's FAB. The `Scaffold` renders the `TopAppBar` and the content in `<main>`. A page sets no outer padding or height of its own.
- The `TopAppBar` picks its M3 kind from what the page passes (`app-bar-and-actions.md` rules 2, 3, 15):
  - Small app bar on a top-level page: one 64px row with the title at the left and the actions at the right.
  - Medium flexible app bar on a sub-page: ← and the actions in the row, the headline (up to two lines) and subtitle under it. When the headline scrolls under the row, the bar collapses to a small bar with the title, and stays small until the page is back at the top.
  - Search app bar on a page where search is the main function (the Exercises home): the search bar is the bar; the title is an `h1` for screen readers only.
- The row stays at the top. It has the `bg` colour at the top of the page and fills with `surface-container` once the page scrolls, with no shadow (`app-bar-and-actions.md` rule 14).
- Leading: ← on every sub-page; it does what system Back does (`history.back()`). The history model keeps the parent under every sub-page, also one the app opened at. A top-level page has no leading button (`app-bar-and-actions.md` rule 7).
- Trailing: one or two `IconButton`s, the most used first. An `OverflowMenu` (⋮) only when the actions do not fit as icon buttons (`app-bar-and-actions.md` rules 8–10).
- The top-level destinations are one list: `src/lib/navigation/destinations.ts` (id, label, href, icon, badge). The `NavBar`, the back rules and `goToPage` read it; nothing else names them. The bar holds three to five. A destination with several features is a hub page that links to its sub-pages, as Exercises does.
- A global action that is no destination (such as an account) is a trailing `IconButton` on the top-level pages.

## Elevation & Depth

No shadows. Depth comes from background colour: `bg`, then `surface`, then `raised`. A sheet or dialog also dims the page with `scrim`.

## Shapes

- Buttons, cards and inputs: `--radius` (6px).
- A sheet: 12px corners at the top, square at the bottom.
- The FAB: 20px corners.
- An empty state: a card with a dashed `line` border (`EmptyCard`).

## Motion

The tokens are in `src/lib/styles/tokens.css` as M3's standard springs turned into CSS curves (`motion-and-transitions.md` rules 8 and 9). Read them from script with `motionMs()` (`src/lib/components/motion.ts`). Use a token for every motion.

- A sheet slides up in 500ms on the spatial spring (`sheet-enter`, `--motion-spatial-default`) and leaves in 200ms, speeding up (`exit`). Its scrim fades in over 200ms (`fade`).
- A full-screen dialog slides up in 750ms (`full-screen-enter`, `--motion-spatial-slow`). A form that the FAB opens grows out of the FAB in a container transform of the same 750ms. Both leave in 200ms (`exit`).
- A menu expands down and a snackbar expands up, in 200ms (`fade`, the effects curve).
- Focused search grows out of the tapped search bar in a container transform of 350ms on the spatial spring (`search-enter`, `--motion-spatial-fast`). When it opens again with results, with no tap, it fades in over 200ms (`fade`).
- Page changes run as a view transition on `#page-scroll`; the `NavBar` stays (`src/lib/navigation/transition.ts`):
  - Fade through between top-level destinations, and between pages at the same level: the old page fades out in 90ms, the new one fades in over 210ms.
  - Slide forward or back within one destination: 500ms on the spatial spring, with a 200ms fade.
  - No page motion when the app opens straight at a sub-page.
- Reduced motion: every slide, expand and transform becomes a 150ms linear fade (`reduced`).

## Voice & Content

- Use the `GLOSSARY.md` terms with a capital letter: "Workout Day", not "day" or "workout".
- A button label is a verb that says what happens ("Save", "Delete", "Rename"). "Cancel" leaves with no change. A confirm button is never "Done", "OK" or "Yes".
- A confirm title is a question that names the item: "Delete Bench Press?". The text under it states the consequence: what is lost.
- **App rule:** the UI explains itself. No page text tells the Owner how to use the UI. An empty state shows a title only ("No Programs yet"). A dialog body states consequences only.

## Components

Shared components are in `src/lib/components/`. Use them, or add the new case to them; make no new sheet, button or confirm style.

| Component          | What it is                                                                                                                                                                                                                                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Sheet`            | Bottom sheet over a `scrim`. Open with `openSheet(name)`. Closes on Back, Esc, scrim, swipe down and its drag handle; Tab stays inside.                                                                                                                                                                                   |
| `FullScreenDialog` | A create or edit form: ✕, title, "Save". Asks "Discard changes?" on ✕, Esc or Back with changes; Tab stays inside. With `from`, it grows out of that box.                                                                                                                                                                 |
| `OverflowMenu`     | The ⋮ button and its menu of item actions.                                                                                                                                                                                                                                                                                |
| `SwipeRow`         | A list row with one swipe action behind it. Swipe right to left to open; a full swipe (60% of the row, or 48px past open) does the action. Put the action in a ⋮ menu too.                                                                                                                                                |
| `SearchBar`        | The search bar: a search icon and the hint ("Search Exercises"). A tap opens `SearchView`. The search app bar holds it; on a sub-page it sits at the top of the content.                                                                                                                                                  |
| `SearchView`       | Focused search, full screen: a flat header with ← (Back), the text field and ✕ to clear, a divider under it, and results in a list below. Open with `openSheet(name)`. Closes on ←, Esc and Back; Tab stays inside.                                                                                                       |
| `Fab`              | "+" at the lower right above the `NavBar`, for the page's one create action. Stays on scroll and does not move for the snackbar. Its `label` is the accessible name and a tooltip on hover and keyboard focus. **App rule:** the FAB is the 56px FAB. M3 recommends the 80px medium FAB; the Owner chose the smaller one. |
| `Snackbar`         | One message above the `NavBar` and above a FAB, with at most one action ("Undo"). Show it with `showSnackbar`.                                                                                                                                                                                                            |
| `BasicDialog`      | Every confirm and acknowledgement: a centred box over a `scrim` with a headline, a short text and one or two text buttons, the confirm last. Add the class `danger` to a destructive button. Open with `openSheet(name)`. Closes on Back, Esc and scrim; Tab stays inside.                                                |
| `AppShell`         | The root layout: the scrolling page area (`#page-scroll`), the `Snackbar` and the `NavBar`. See "Shell".                                                                                                                                                                                                                  |
| `Scaffold`         | The frame of every page: `<main>` with the `TopAppBar` and the content, then the page's `Fab`. Sets the page margins and the room under a FAB.                                                                                                                                                                            |
| `TopAppBar`        | The top app bar on every page: small, medium flexible or search (see "Shell").                                                                                                                                                                                                                                            |
| `IconButton`       | A 24px icon in a 48 × 48px target with an `aria-label`: ← and the actions in the `TopAppBar`.                                                                                                                                                                                                                             |
| `Icon`             | A 24px path icon, stroked or filled (`Icon` type in `destinations.ts`).                                                                                                                                                                                                                                                   |
| `NavBar`           | The navigation bar at the bottom of every page: the destinations in `destinations.ts`, with the badge (`Dot`) of a destination.                                                                                                                                                                                           |
| `EmptyCard`        | The dashed card a page shows when its list is empty: a title only.                                                                                                                                                                                                                                                        |
| `Dot`              | The red dot: changes cannot sync until the Owner acts.                                                                                                                                                                                                                                                                    |
| `settings/*`       | `Group`, `Row`, `Pill` and `WideButton` (`primary` or `outlined`) for the Settings page and the error page.                                                                                                                                                                                                               |

## Interaction rules

1. Create and edit forms use a full-screen dialog: ✕ top left, "Save" top right, "Discard changes?" on close with changes. Save is never disabled. (`dialog-and-full-screen-form.md` rules 2–5)
2. Rename of one value uses a basic dialog with one text field, "Cancel" and "Rename". (`rename-single-field.md`)
3. A delete that the app can undo happens at once, with an "Undo" snackbar that stays until the Owner acts. Confirm first only when it cannot be undone. (`delete-and-undo.md`, `snackbar.md`)
4. A sheet that is not full height has no "Done" and no close button. Never open a sheet on a sheet: show the second step in the same sheet with a back control at the top left. (`bottom-sheet.md` rules 3 and 7)
5. A row's item actions go in a ⋮ menu at its trailing end; every swipe action is also there. (`list-swipe-and-item-menu.md` rules 10–12, 16)
6. "+ Add …" as the last row adds items to a list inside a page (Exercises in a Workout Day). A page's single main create action is a `Fab`, such as "Add Exercise" on the Exercises pages; no FAB where the page cannot create (Archived). The snackbar sits above the FAB; the FAB does not move. (`fab-and-add.md`, `snackbar.md` rules 6 and 11)
7. Back closes the topmost temporary surface (menu, sheet, dialog, search, selection) before it leaves the page. A snackbar does not take Back. (`back-navigation.md` rule 1)
8. A number field is a text field with the numeric keyboard and a unit suffix. − and + buttons may sit beside it, never as the only way. (`text-and-number-fields.md` rule 6)
9. Every tap target is at least 48 × 48px; every icon-only button has an `aria-label`; keyboard focus shows a 2px `accent` outline. (`touch-targets-and-accessibility.md` rules 1, 4, 10)
10. **App rule:** an item that other records can refer to (an Exercise) has one remove action: Delete when nothing refers to it, Archive when something does, Restore when it is Archived. Never two remove actions, and never a disabled one (this replaces `list-swipe-and-item-menu.md` rule 11 for remove actions). It acts at once with Undo, the same in the swipe, every ⋮ menu and the item page (`src/lib/exercises/item-action.ts`). (`delete-and-undo.md`)
11. An item page's app bar holds Edit and the item's one remove action as `IconButton`s, Edit first, and no ⋮. Edit opens the full-screen edit dialog. No Edit button on the page; an Archived item has no Edit. (`app-bar-and-actions.md` rules 8–10)
12. Every confirm ("Sign out?", "Discard changes?") and every acknowledgement is a `BasicDialog`, a centred box, never a sheet. Its buttons are "Cancel" and a verb, the verb at the right. A one-button acknowledgement names what happens next ("Keep editing"), never "OK". A Save that fails for a reason no field shows opens a `BasicDialog` over the form; the form keeps what was typed. (`dialog-and-full-screen-form.md` rules 5, 6 and 9)
13. Search is separate from create. The `SearchBar` opens `SearchView`, which lists that page's items first. A result opens its page; Back from that page opens search again with the same text. With no exact match, search offers a text button "Add “…”" that opens the add form with the name filled in. When nothing matches, search shows one message, "No Exercise matches “…”", with "Add “…”" under it. (`chips-and-search.md` rules 6–11, `back-navigation.md` rule 3)
14. Every page has the `TopAppBar`. A sub-page has ← at the left, and ← does what Back does. (`app-bar-and-actions.md` rule 7, `back-navigation.md`)
15. Pick one of a list with radio buttons (the primary Muscle; a tap picks and closes the sheet, the arrow keys move the pick, Space or Enter confirms). Pick any number with checkboxes (the secondary Muscles). A whole row is the target. (`selection-controls.md` rules 2, 3, 7, 13)
16. An Exercise row is an M3 list item: the name as the headline, the primary Muscle as supporting text, and ⋮ as the only trailing element. Its elements are centred vertically; at 88px or taller (three lines) they align to the top. (`list-swipe-and-item-menu.md` rules 3, 6, 10)
17. **App rule:** a swipeable row opens from right to left, as `SwipeRow` does. Where a page must have both tabs and swipeable rows, the row wins and the Owner taps a tab to change tabs. (`list-swipe-and-item-menu.md` rule 13, `tabs-and-navigation-bar.md` rule 12)
18. The error page offers "Go to Home". For an error other than a missing page (404), it also offers "Try again", which loads the page again. (`src/routes/+error.svelte`)
19. Dividers go between list items only; the last item of a list or group has none. Draw the line above each item but the first (`.item + .item { border-top: … }`). M3: "Limit dividers". (`src/lib/exercises/ExerciseRow.svelte`)

## Do's and Don'ts

- Do use one `accent` button per screen, for the main action.
- Do use `danger` for destructive buttons. Don't use it for an action that keeps the data, such as Sign out.
- Do use the tokens for every colour, font, radius and motion.
