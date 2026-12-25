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
  danger-soft: '#d65c5c'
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
    lineHeight: 1.05
    letterSpacing: -0.02em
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
  button-strong:
    fontFamily: Space Grotesk
    fontSize: 16px
    fontWeight: 700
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
  page: 24px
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
    typography: '{typography.button-strong}'
    rounded: '{rounded.md}'
    padding: 14px
  button-secondary:
    textColor: '{colors.ink}'
    typography: '{typography.button}'
    rounded: '{rounded.md}'
    padding: 14px
  button-danger:
    textColor: '{colors.danger}'
    typography: '{typography.button-small}'
    rounded: '{rounded.md}'
    padding: 0 12px
  sheet:
    backgroundColor: '{colors.raised}'
    rounded: '{rounded.sheet}'
    padding: 0 24px 24px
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
  top-app-bar-delete:
    textColor: '{colors.danger-soft}'
  button-group:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.muted}'
    typography: '{typography.button}'
    rounded: '{rounded.md}'
    height: 48px
  button-group-on:
    backgroundColor: '{colors.accent}'
    textColor: '{colors.accent-ink}'
    rounded: '{rounded.md}'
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

Behaviour follows Material 3 (M3) strictly: read the `material-behaviour` skill (`.agents/skills/material-behaviour/`; file names below are in that folder). The look (colours, type, shapes, tokens) is our own, built in our own components, with no component library. A rule marked **App rule** differs from or adds to M3 by the Owner's choice; keep it. Where this file and the skill disagree, this file wins, also where no App rule is marked.

## Overview

A workout tracker for one Owner, on a phone, often mid-workout. Dark only. Grey text on near-black, one lime `accent` for the main action and for group and section names, `danger` red only for destructive actions. Numbers and small labels use a monospace font so that columns of weights and reps line up.

## Colors

Use the custom properties (`var(--accent)`). Hard-code no colour.

| Token               | Use                                                                                                                                                   |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bg`                | Page background, list rows, and the top app bar at the top of the page.                                                                               |
| `surface`           | Cards, fields and pills on the page.                                                                                                                  |
| `surface-container` | The top app bar once the page scrolls under it, with no shadow. It stands out from `bg` 1.14:1, as M3's dark surface container does from its surface. |
| `raised`            | Sheets, dialogs, menus, the snackbar and the search bar.                                                                                              |
| `muted`             | Secondary text, labels, lead lines, the sheet drag handle (4.9:1 on `raised`).                                                                        |
| `dim`               | Disabled or Archived items. Never for text or a control that must be seen.                                                                            |

## Typography

One title per page: the `TopAppBar` `h1`. A `.lead` line in `muted` may follow it at the top of the content with a fact about the page, such as a count.

The fonts are bundled with the app (Fontsource, Latin subsets of the weights we use), never loaded from Google Fonts, so the app looks the same offline.

## Layout

- Mobile first: one hand, phone upright.
- Page sides use `--page-margin` (24px). Sheets, full-screen dialogs and the search view use it too. Between sections 28px (`lg`). Between items in a row or stack 8px or 12px (`xs`, `sm`).
- Place anything from the shell variables in `global.css`, never from a fixed number.
- A sub-page's search bar sits at the top of its content, right under the top app bar.
- A page's one create action is a FAB at the lower right, 16px above the `NavBar`. Other main actions go near the bottom, where the thumb is.
- **App rule:** the FAB is M3's 56px FAB, not the 80px medium FAB that M3 recommends most.

## Shell

- Each page renders one `Scaffold`. A page sets no outer padding or height of its own.
- Use the search app bar only on a page where search is the main function (the Exercises home). It is M3's 56px search bar, with the 24px page margin above it and at each side, so it lines up with the content. Focused, it opens M3's full-screen search view.
- Leading: ← on every sub-page; it does what system Back does (`history.back()`). The history model keeps the parent under every sub-page, also one the app opened at. A top-level page has no leading button (`app-bar-and-actions.md` rule 7).
- The top-level destinations are a single list (`src/lib/navigation/destinations.ts`); nothing else names them. A destination with several features is a hub page that links to its sub-pages, as Exercises does.
- A global action that is no destination (such as an account) is a trailing `IconButton` on the top-level pages.

## Elevation & Depth

No shadows. Depth comes from background colour: `bg`, then `surface`, then `raised`. A sheet or dialog also dims the page with `scrim`.

## Voice & Content

- Use the `GLOSSARY.md` terms with a capital letter: "Workout Day", not "day" or "workout".
- **App rule:** the UI explains itself. No page text tells the Owner how to use the UI. An empty state shows a title only ("No Programs yet"). A dialog body states consequences only.

### Sync status in Settings

No sync failure is silent. Settings shows the sync state (`src/lib/sync/status.ts`):

| State     | When                                                                           | What Settings shows                                                                                                   |
| --------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `idle`    | The last sync worked, or none has run yet.                                     | "Last synced …", or "Not synced yet".                                                                                 |
| `syncing` | A sync runs now.                                                               | "Syncing…", with the number of changes pulled so far.                                                                 |
| `sign-in` | Signed out, or the server refused the Auth Session (401) or the account (403). | "Sign in to sync". Changes wait in the outbox. Signed out with nothing waiting: no sync row, only the sign-in button. |
| `offline` | The server could not be reached, or failed (5xx).                              | "Offline, tries again later". This is not an error the Owner must handle.                                             |
| `error`   | Any other failure, such as a 400 or an answer that sync can't read.            | "Sync stopped because of an error". Changes wait, and the next sync that works clears it.                             |

Settings also shows how many changes wait to be sent. When changes wait and the state is `sign-in` or `error`, Settings in the navigation bar shows a dot.

## Components

Shared components are in `src/lib/components/`. Use them, or add the new case to them; make no new sheet, button or confirm style.

- `ButtonGroup`: M3's segmented button, for one choice of two to five options in a row, such as "Logged as". It fills the width of its surface. The options are connected, with `rounded.md` outer corners and square inner corners. The pressed option fills in `accent` and shows a ✓ check mark before its label, so the state shows by an icon as well as by colour. **App rule:** the Owner chose M3's segmented button. This replaces "Do not build a segmented button" in `selection-controls.md` rule 4, and the shape change in rule 12; the rest of both rules stays.

## Interaction rules

1. The Exercises pages have a FAB, "Add Exercise". The Archived page cannot create, so it has no FAB.
2. **App rule:** an item that other records can refer to (an Exercise) has one remove action: Delete when nothing refers to it, Archive when something does, Restore when it is Archived. Never two remove actions, and never a disabled one (for remove actions, this replaces the skill's advice to show an unusable menu item disabled). It acts at once with Undo, the same in the swipe, every ⋮ menu and the item page (`src/lib/exercises/item-action.ts`). (`delete-and-undo.md`)
3. An item page's app bar holds Edit and the item's one remove action as `IconButton`s, Edit first, and no ⋮. Edit opens the full-screen edit dialog. No Edit button on the page; an Archived item has no Edit. (`app-bar-and-actions.md` rules 8–10)
4. A Save that fails for a reason no field shows opens a `BasicDialog` over the form; the form keeps what was typed. (`dialog-and-full-screen-form.md` rule 9)
5. Back from a search result's page opens search again with the same text. With no exact match, search offers a text button "Add “…”" that opens the add form with the name filled in.
6. The primary Muscle is a radio button; the secondary Muscles are checkboxes. (`selection-controls.md`) **App rule:** both Muscle sheets have a Done button. A tap on a Muscle only marks or ticks it, and the sheet stays open. Done (or Enter on a primary Muscle) confirms the choice and closes the sheet. Back, Esc, a swipe down or a tap on the scrim close it with no change. The Owner chose this. For these sheets, it replaces the skill's advice on Done and close buttons, on using a full-screen dialog for a choice saved with a button, and on the five-option limit for radio buttons.
7. **App rule:** where a page must have both tabs and swipeable rows, the row wins and the Owner taps a tab to change tabs. (`tabs-and-navigation-bar.md` rule 12)
8. Dividers go between list items only; the last item of a list or group has none. Draw the line above each item but the first (`.item + .item { border-top: … }`). M3: "Limit dividers". (`src/lib/exercises/ExerciseRow.svelte`)
9. A selected list item shows its selection through its control (and an optional selected container), never by recolouring its label. The radio or checkbox fills in `accent`; the label stays `ink`, so it never looks like an `accent` group subheader. (`selection-controls.md`, `src/lib/exercises/ExerciseDialog.svelte`)
10. A swipe down closes a bottom sheet as Back does; a dialog under it stays, with its changes. A sheet taller than half the screen opens at half height, and a tap on the drag handle expands it. (`src/lib/components/Sheet.svelte`)
11. On an item page, after a Delete the page goes back. An Archived item shows "Archived" under its name. The Undo of Delete or Archive is Restore; the Undo of Restore is Archive.
12. A pressed control, or one whose menu is open, shows a state layer: its content colour (`currentColor`) at 10%, M3's pressed state-layer opacity. The token is `--state-pressed`, and the `.state-layer` class applies it. (`src/lib/styles/tokens.css`, `src/lib/styles/global.css`)
13. **App rule:** the FAB comes after the page content (`main`) in focus order, because focus follows source order, top to bottom (`touch-targets-and-accessibility.md` rule 8). This replaces the first half of `fab-and-add.md` rule 11, which lets the FAB come early. A focused item never hides under the FAB, because `scroll-padding-bottom` keeps it in view. (`src/lib/components/AppShell.svelte`)
14. **App rule:** in New Exercise, the primary Muscle starts empty ("Pick one"), and Save asks for one. A pre-selected Muscle could be saved by mistake with no warning. This replaces "pre-select one option" in `selection-controls.md` rule 9. (`src/lib/exercises/ExerciseDialog.svelte`)
15. **App rule:** in every list (Exercises, Programs and the Program page's Prescription rows), a row keeps its leading and trailing elements (drag handle, letter label, ⋮) centred vertically, also when its name wraps and the row is 88 dp or taller. This replaces "When the row is 88 dp or taller, or has three or more lines of text, align them to the top" in `list-swipe-and-item-menu.md` rule 6. (`src/lib/exercises/ExerciseRow.svelte`, `src/lib/programs/ProgramRow.svelte`, `src/lib/programs/PrescriptionRow.svelte`)
16. FitAlly is a utilitarian tool, so motion uses M3's standard spring scheme, with little bounce (`motion-and-transitions.md` rule 9). Its lists are text and numbers, so it uses vertical lists, not carousels (`carousel.md`). Cycles are calendar-free, so a Program never asks for a date. A date picker may change the date of a logged session in History, or filter History by a date range (`date-and-time-pickers.md`). Weights, reps and sets need exact numbers, so they use a number field, not a slider (`sliders.md`).

## Do's and Don'ts

- Do use one `accent` button per screen, for the main action.
- Do make the confirm of a two-action dialog `accent`, or `danger` when it destroys data. When the confirm is `accent`, make the dismiss action (such as Cancel) a `muted` text button. When the confirm is `danger`, keep the dismiss action `accent`. **App rule:** M3 uses one colour for both; ours makes the two actions look different. `muted` on `raised` is 4.9:1. (`dialog-and-full-screen-form.md` rule 6)
- Do use `danger` for the confirm button of a destructive action, a destructive ⋮ menu item and the background of a destructive swipe. Don't use it for an app bar icon. **App rule:** Delete in the app bar of an item page is `danger-soft`, a darker, less saturated `danger` with the same hue (5.1:1 on `bg`, 4.4:1 on `surface-container`). M3 makes app bar icons neutral; the Owner wants some colour on this page. Edit, Archive and Restore stay `ink`. Don't use it for an action that keeps the data, such as Sign out.
- Do use outline icons, drawn by `Icon`, in the app bar, the swipe and everywhere else. **App rule:** the Owner chose outline icons. This replaces the skill's advice to use filled icons, in the app bar, the FAB and everywhere else. (`src/lib/components/Icon.svelte`)
- Do use a token for every motion; read it from script with `motionMs()`.
- Do slide a new page in with `left`, not `transform`; `#page-scroll` has `position: relative`. Only the old page is a view-transition picture, so the Owner can tap the live new page during the slide. A `transform` would make `#page-scroll` the frame of its fixed children, such as the FAB and the snackbar. The FAB slides with its page on its own, by `margin-right`. (`src/lib/styles/global.css`, `src/lib/components/Fab.svelte`)
