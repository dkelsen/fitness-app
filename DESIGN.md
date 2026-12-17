---
version: alpha
name: FitAlly
description: A dark, mobile-first, local-first workout tracker (a PWA built with SvelteKit and Svelte 5).
colors:
  primary: '#c6f432'
  bg: '#0e0f11'
  surface: '#17191d'
  raised: '#1f2227'
  ink: '#ededed'
  muted: '#8b8f98'
  dim: '#4a4e57'
  line: '#2a2d33'
  accent: '#c6f432'
  accent-ink: '#0e0f11'
  danger: '#ff5d5d'
  scrim: '#000000aa'
typography:
  title:
    fontFamily: Space Grotesk
    fontSize: 34px
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: -0.02em
  sheet-title:
    fontFamily: Space Grotesk
    fontSize: 22px
    fontWeight: 700
  card-title:
    fontFamily: Space Grotesk
    fontSize: 20px
    fontWeight: 700
  bar-title:
    fontFamily: Space Grotesk
    fontSize: 17px
    fontWeight: 700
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
    duration: 180ms
    delay: 0ms
    timingFunction: ease-out
  scrim-enter:
    duration: 150ms
    delay: 0ms
    timingFunction: ease
  search-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  container-transform:
    duration: 300ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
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
    height: 64px
    padding: 0 4px
  top-app-bar-scrolled:
    backgroundColor: '{colors.surface}'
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
    rounded: '{rounded.md}'
    padding: 28px 20px
---

# FitAlly design

The look of FitAlly and the app's own interaction choices. The front matter tokens copy `src/lib/styles/tokens.css` and the shared components; if they differ, the code is correct and this file must change. Domain terms (Program, Workout Day, Exercise, Prescription, Superset, Cycle, Archived) mean what `GLOSSARY.md` says.

## Overview

A workout tracker for one Owner, on a phone, often mid-workout. Dark only. Grey text on near-black, one lime `accent` for the main action, `danger` red only for destructive actions. Numbers and small labels use a monospace font so that columns of weights and reps line up.

## Colors

Use the custom properties (`var(--accent)`). Hard-code no color.

| Token        | Use                                                                            |
| ------------ | ------------------------------------------------------------------------------ |
| `primary`    | Brand key color for design tools; same lime as `accent`. Code: `--accent`.     |
| `bg`         | Page background.                                                               |
| `surface`    | Cards and rows on the page.                                                    |
| `raised`     | Sheets and other layers above the page.                                        |
| `ink`        | Main text.                                                                     |
| `muted`      | Secondary text, labels, lead lines, the sheet drag handle (4.9:1 on `raised`). |
| `dim`        | Disabled or Archived items. Never for text or a control that must be seen.     |
| `line`       | Borders and dividers (the `divider` component: a 1px line).                    |
| `accent`     | The one main action on a screen.                                               |
| `accent-ink` | Text on an `accent` background.                                                |
| `danger`     | Destructive actions and the red `Dot`.                                         |
| `scrim`      | The dimmed page behind a sheet.                                                |

## Typography

- Space Grotesk (`--font-ui`) for all text.
- JetBrains Mono (`--font-num`) for numbers and small uppercase labels (the `.label` class).
- One title per page: the `TopAppBar` headline (the page's `h1`, 34px bold). A `.lead` line in `muted` can follow it at the top of the content.

## Layout

- Mobile first: one hand, phone upright.
- Page sides 20px (`md`). Between sections 28px (`lg`). Between items in a row or stack 8px or 12px (`xs`, `sm`).
- Every page is a `Scaffold` inside the `AppShell` (see "Shell" below): the `TopAppBar` at the top, the content, the `NavBar` at the bottom. A page sets no outer padding or height of its own.
- The shell's sizes are CSS variables in `global.css`: `--nav-height`, `--top-bar-height`, `--page-margin`, `--fab-room`, `--safe-top` and `--safe-bottom`. Place anything from them, never from a fixed number.
- A page's search bar sits at the top of its content, right under the top app bar.
- A page's one create action is a FAB at the lower right, 16px above the `NavBar`. Other main actions go near the bottom, where the thumb is.

## Shell

How every page is framed, and how to grow it. For agents: keep to this, so a new feature or a moved destination changes one place.

- `AppShell` (the root layout) holds the scrolling page area (`#page-scroll`), the `Snackbar` and the `NavBar`.
- Each page renders one `Scaffold`: `title`, optional `subtitle`, `back` on a sub-page, `actions` for the bar, `fab` for the page's FAB. The `Scaffold` renders the `TopAppBar` and the content in `<main>`.
- The `TopAppBar` is an M3 large top app bar: the title is a large headline under a 64px row. The row stays at the top; when the headline scrolls under it, the row fills with `surface` and shows the title small. Every page uses it, top-level pages too, so the title sits in the same place everywhere.
- Leading: ← (`back`) on every page under a top-level destination. It does what system Back does (`history.back()`), and the history model keeps the parent under every sub-page, also one the app opened at. Top-level pages have no leading button.
- Trailing (`actions`): one or two `IconButton`s, then an optional `OverflowMenu` (⋮), last.
- The top-level destinations are one list: `src/lib/navigation/destinations.ts` (id, label, href, icon, badge). The `NavBar`, the back rules and `goToPage` read it. Nothing else names them. The bar takes three to five.
- To move Settings (or account) to the top app bar later:
  1. Remove its entry from `destinations.ts`.
  2. Give the top-level pages a trailing action: an `IconButton` that goes to `/settings`, with the `Dot` when `showsDot` is true (the `sync-problem` badge moves with it).
  3. Give the Settings page `back`, as it is then a sub-page.
- New features (food, body weight, charts, running) group into at most five destinations. A destination with several features is a hub page that links to its sub-pages, as Exercises does.
- Safe areas: `--safe-top` and `--safe-bottom` are `env(safe-area-inset-*)`, 0 until `app.html` asks for `viewport-fit=cover`. The `TopAppBar` row and the `NavBar` already add them.

## Elevation & Depth

No shadows. Depth comes from background color: `bg`, then `surface`, then `raised`. A sheet also dims the page with `scrim`.

## Shapes

- Buttons, cards and inputs: `--radius` (6px).
- A sheet: 12px corners at the top, square at the bottom.
- An empty state: a card with a dashed `line` border (`EmptyCard`).

## Motion

- A sheet slides up in 180ms (ease-out); its scrim fades in over 150ms. Use these tokens for sheets. A full-screen dialog slides up the same way.
- Focused search fades in over 200ms (`search-enter`).
- A form that a FAB opens grows out of the FAB in 300ms (`container-transform`, a clip from the FAB's box to the full screen). With reduced motion it opens at once.
- A menu expands down and a snackbar expands up, in 200ms (`cubic-bezier(0.34, 0.8, 0.34, 1)`).
- For new motion with no token, pick the kind and curve in `.agents/skills/material-behaviour/motion-and-transitions.md`, then add a token here.

## Voice & Content

- Use the `GLOSSARY.md` terms with a capital letter: "Workout Day", not "day" or "workout".
- A button label is a verb that says what happens ("Save", "Delete", "Rename"). "Cancel" leaves with no change. A confirm button is never "Done", "OK" or "Yes".
- A confirm title is a question that names the item: "Delete Bench Press?". The text under it says what is lost.

## Components

Shared components are in `src/lib/components/`. Use them, or add the new case to them; make no new sheet, button or confirm style.

| Component          | What it is                                                                                                                                                                                                                                                                 |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Sheet`            | Bottom sheet over a `scrim`. Open with `openSheet(name)`. Closes on Back, Esc, scrim, swipe down and its drag handle; Tab stays inside.                                                                                                                                    |
| `FullScreenDialog` | A create or edit form: ✕, title, "Save". Asks "Discard changes?" on ✕, Esc or Back with changes; Tab stays inside.                                                                                                                                                         |
| `OverflowMenu`     | The ⋮ button and its menu of item actions.                                                                                                                                                                                                                                 |
| `SwipeRow`         | A list row with one swipe action behind it. Swipe right to left to open; a full swipe (60% of the row, or 48px past open) does the action. Put the action in a ⋮ menu too.                                                                                                 |
| `SearchBar`        | The search bar at the top of a page's content: a search icon and the hint ("Search Exercises"). A tap opens `SearchView`.                                                                                                                                                  |
| `SearchView`       | Focused search, full screen: ← (Back), the text field, ✕ to clear, results in a list below. Open with `openSheet(name)`. Closes on ←, Esc and Back; Tab stays inside.                                                                                                      |
| `Fab`              | The FAB: "+" at the lower right above the `NavBar`, for the page's one create action. Stays on scroll. Pass its box to `FullScreenDialog` `from` so the form grows out of it.                                                                                              |
| `Snackbar`         | One message above the `NavBar` and above a FAB, with at most one action ("Undo"). Show it with `showSnackbar`.                                                                                                                                                             |
| `BasicDialog`      | Every confirm and acknowledgement: a centred box over a `scrim` with a headline, a short text and one or two text buttons, the confirm last. Add the class `danger` to a destructive button. Open with `openSheet(name)`. Closes on Back, Esc and scrim; Tab stays inside. |
| `AppShell`         | The root layout: the scrolling page area (`#page-scroll`), the `Snackbar` and the `NavBar`. See "Shell".                                                                                                                                                                   |
| `Scaffold`         | The frame of every page: `<main>` with the `TopAppBar` and the content, then the page's `Fab`. Sets the page margins and the room under a FAB.                                                                                                                             |
| `TopAppBar`        | The large top app bar on every page: ← on a sub-page (same as Back), the title as a headline with an optional subtitle, and trailing actions. The row stays on scroll and shows the title small once the headline is under it.                                             |
| `IconButton`       | A 24px icon in a 48 × 48px target with an `aria-label`: ← and the actions in the `TopAppBar`.                                                                                                                                                                              |
| `Icon`             | A 24px path icon, stroked or filled (`Icon` type in `destinations.ts`).                                                                                                                                                                                                    |
| `NavBar`           | The navigation bar at the bottom of every page: the destinations in `destinations.ts`, with the badge (`Dot`) of a destination.                                                                                                                                            |
| `EmptyCard`        | The dashed card a page shows when its list is empty.                                                                                                                                                                                                                       |
| `Dot`              | The red dot: changes cannot sync until the Owner acts.                                                                                                                                                                                                                     |
| `settings/*`       | `Group`, `Row`, `Pill` and `WideButton` (`primary` or `outlined`) for the Settings page and the error page.                                                                                                                                                                |

## Interaction rules

Behaviour follows Material 3: read the `material-behaviour` skill (`.agents/skills/material-behaviour/`; file names below are in that folder). Our own components, no component library. The app's choices:

1. Create and edit forms use a full-screen dialog: ✕ top left, "Save" top right, "Discard changes?" on close with changes. Save is never disabled. (`dialog-and-full-screen-form.md`)
2. Rename of one value uses a basic dialog with one text field, "Cancel" and "Rename". (`rename-single-field.md`)
3. A delete that the app can undo happens at once, with an "Undo" snackbar that stays until the Owner acts. Confirm first only when it cannot be undone. (`delete-and-undo.md`, `snackbar.md`)
4. A sheet that is not full height has no "Done" and no close button. Never open a sheet on a sheet: show the second step in the same sheet with a back control at the top left. (`bottom-sheet.md`)
5. Item actions (Delete, Archive, Duplicate) go in a ⋮ menu; every swipe action is also there. The app bar has one page action, two at most. (`list-swipe-and-item-menu.md`, `app-bar-and-actions.md`)
6. "+ Add …" as the last row adds items to a list inside a page (Exercises in a Workout Day). A page's single main create action is a `Fab`, such as "Add Exercise" on the Exercises pages; no FAB where the page cannot create (Archived). (`fab-and-add.md`)
7. Back closes the topmost temporary surface (menu, sheet, dialog, search, selection) before it leaves the page. A snackbar does not take Back. (`back-navigation.md`)
8. A number field is a text field with the numeric keyboard and a unit suffix. − and + buttons may sit beside it, never as the only way. (`text-and-number-fields.md`)
9. Every tap target is at least 48 × 48px; every icon-only button has an `aria-label`; keyboard focus shows a 2px `accent` outline. (`touch-targets-and-accessibility.md`)
10. An item that other records can refer to (an Exercise) has one remove action, never two and never one disabled: Delete when nothing refers to it, Archive when something does, Restore when it is Archived. It acts at once with Undo, the same in the swipe and every ⋮ menu (`src/lib/exercises/item-action.ts`). (`delete-and-undo.md`)
11. An item page puts Edit as an `IconButton` in the `TopAppBar`, before ⋮; it opens the full-screen edit dialog. No Edit button on the page. (`app-bar-and-actions.md`)
12. Every confirm ("Sign out?", "Discard changes?") and every acknowledgement is a `BasicDialog`, a centred box, never a sheet. Its buttons are "Cancel" and a verb, the verb at the right. A one-button acknowledgement names what happens next ("Keep editing"), never "OK". A Save that fails for a reason no field shows opens a `BasicDialog` over the form; the form keeps what was typed. (`dialog-and-full-screen-form.md` rules 5, 6 and 9)
13. Search is separate from create. A page's `SearchBar` opens `SearchView`, which searches that page's items first. A result opens its page; Back from that page opens search again with the same text. With no exact match, search offers a text button "Add “…”" that opens the add form with the name filled in. (`chips-and-search.md`, `back-navigation.md`)
14. Every page has the `TopAppBar`. A page under a top-level destination has ← at the left, and ← does what Back does. (`app-bar-and-actions.md` rule 3, `back-navigation.md`)
15. Pick one of a list with radio buttons (the primary Muscle; a tap picks and closes the sheet, the arrow keys move the pick, Space or Enter confirms). Pick any number with checkboxes (the secondary Muscles). A whole row is the target. (`selection-controls.md`)

## Do's and Don'ts

- Do use one `accent` button per screen, for the main action.
- Do use `danger` for destructive buttons. Don't use it for an action that keeps the data, such as Sign out.
- Do use the tokens for every color, font and radius.
