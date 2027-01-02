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
  top-app-bar-scrolled:
    backgroundColor: '{colors.surface-container}'
    textColor: '{colors.ink}'
  snackbar:
    backgroundColor: '{colors.raised}'
    textColor: '{colors.ink}'
  nav-bar:
    backgroundColor: '{colors.bg}'
    textColor: '{colors.muted}'
  button-group:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.muted}'
  search-bar:
    backgroundColor: '{colors.raised}'
    textColor: '{colors.muted}'
  button-primary:
    backgroundColor: '{colors.accent}'
    textColor: '{colors.accent-ink}'
  nav-bar-active:
    backgroundColor: '{colors.raised}'
    textColor: '{colors.accent}'
  button-danger:
    textColor: '{colors.danger}'
  top-app-bar-delete:
    textColor: '{colors.danger-soft}'
  menu-item-disabled:
    textColor: '{colors.dim}'
  divider:
    backgroundColor: '{colors.line}'
  sheet-scrim:
    backgroundColor: '{colors.scrim}'
---

# FitAlly design

The look of FitAlly and its own rules. Behaviour follows Material 3 (M3) strictly: read the `material-behaviour` skill (`.agents/skills/material-behaviour/`; file names below are in that folder). Where this file and the skill disagree, this file wins. An **App rule** differs from or adds to M3 by the Owner's choice; keep it.

The front matter tokens copy `src/lib/styles/`; if they differ, the code is correct and this file must change. Its `components` list only the colour pairs that `pnpm lint:design` checks for contrast, and the colours that it must see used. Domain terms mean what `GLOSSARY.md` says.

## Overview

A workout tracker for one Owner, used with one hand on an upright phone, often mid-workout. Dark only.

## Colors

| Token               | Use                                                                                                                                                                                                                                                              |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bg`                | Page background, list rows, and the top app bar at the top of the page.                                                                                                                                                                                          |
| `surface`           | Cards, fields and pills on the page.                                                                                                                                                                                                                             |
| `surface-container` | The top app bar once the page scrolls under it.                                                                                                                                                                                                                  |
| `raised`            | Sheets, dialogs, menus, the snackbar and the search bar.                                                                                                                                                                                                         |
| `scrim`             | Dims the page behind a sheet or dialog.                                                                                                                                                                                                                          |
| `muted`             | Secondary text, labels, lead lines, the sheet drag handle.                                                                                                                                                                                                       |
| `dim`               | Disabled or Archived items. Never for text or a control that must be seen.                                                                                                                                                                                       |
| `accent`            | What the Owner can do, what is selected or on now, and what names or links a group. One filled button per screen, for the main action. Never for information, such as a letter label, a count, "Next" or a logged Set: that is `muted` or `ink`.                 |
| `danger`            | The step that deletes an item, discards input, or ends something before it is complete: the confirm button, a ⋮ menu item, the background of a swipe. Also errors, such as a field error, and the dot for a sync problem. Nothing else, and not an app bar icon. |
| `danger-soft`       | **App rule:** Delete as an icon button, in an app bar or a sheet. M3 makes these icons neutral; Edit, Archive and Restore stay `ink`.                                                                                                                            |

- **App rule:** the small line of a lift in Progress is `accent` when the lift goes up, `danger` when it goes down and `muted` otherwise, although it is information. Its accessible name says the trend in words, so colour is not the only sign.
- Use the custom properties (`var(--accent)`). Hard-code no colour.
- A step that keeps the data (Sign out), skips something with Undo (Skip), or only opens a question (End Cycle in a ⋮ menu) is not `danger`. Deleting an item is, also with Undo.
- Use no shadows. Depth comes from `bg`, then `surface`, then `raised`.

## Typography

- Numbers and small labels use the monospace `--font-num`, so that columns of weights and reps line up.
- A page has one title: the `TopAppBar` `h1`. On a top-level page only screen readers get it, because the navigation bar names the page. A `.lead` line may follow it at the top of the content with a fact about the page, such as a count.

## Layout

- Each page renders one `Scaffold` and sets no outer padding or height of its own.
- Page sides use `--page-margin`, also in sheets, full-screen dialogs, the search bar and the search view. Leave 28px (`--space-lg`) between sections, and `--card-gap` (12px) between cards in a list. Elsewhere, `--space-xs` (8px) is the default inside one row or component, such as buttons side by side, chips, or an icon and its label. `--space-sm` (12px) is between input fields side by side, as in the log sheet (8px on a screen narrower than 412px). `--space-md` (20px) is between stacked fields in a full-screen dialog, as in the Program and Prescription dialogs.
- Place anything from the shell variables in `global.css`, never from a fixed number.
- A sub-page's search bar sits at the top of its content, right under the top app bar.
- Main actions other than the FAB go near the bottom, where the thumb is. A main button that the Owner may need at any scroll position goes in the `footer` of `Scaffold`, which stays on the screen.
- **App rule:** a main button follows the content, not in the `footer`, when the Owner needs it only after the content (Finish) or the content is one short message (an empty Home). While its step would come too early, as Finish does with Sets missing, it has a `surface` fill, not `accent`.
- **App rule:** the FAB is M3's 56px FAB, not the 80px medium FAB that M3 recommends most (`fab-and-add.md` rule 3).
- **App rule:** the FAB comes after the page content (`main`) in focus order. This replaces the first half of `fab-and-add.md` rule 11. `scroll-padding-bottom` in `AppShell` keeps a focused item out from under the FAB.

## Navigation

- Every sub-page has ←, which does what system Back does. A top-level page has no leading button.
- A page where the Owner carries out a task (a Cycle Day, logging) shows no navigation bar (`showsNavBar`), and ← goes to Home.
- **App rule:** while a task is in progress (a Lifting Session), each top-level page offers the way back to it: in the content where the page shows the task (Home), otherwise in one bar above the navigation bar (`ResumeBar`). The FAB, the snackbar and menus stay above that bar. This replaces "show no toolbar" in `tabs-and-navigation-bar.md` rule 9 and `app-bar-and-actions.md` rule 19.
- Only `src/lib/navigation/destinations.ts` names the top-level destinations. A destination with several features is a hub page that links to its sub-pages, as Exercises does.
- Open and close a sheet or dialog with `openSheet()` and `closeSheet()` (`src/lib/navigation/navigation.ts`). They put it in the browser history, so Back closes it.
- A global action that is no destination, such as an account, is a trailing `IconButton` on the top-level pages.
- Back from a search result's page opens search again with the same text. With no exact match, search offers "Add “…”", which opens the add form with the name filled in.
- **App rule:** Back in the Swap flow leaves the whole flow and returns to the logging page, not to the step before. A form with changes still asks before it discards them.
- **App rule:** where a page must have both tabs and swipeable rows, the row wins and the Owner taps a tab to change tabs (`tabs-and-navigation-bar.md` rule 12).

## Voice & Content

- Use the `GLOSSARY.md` terms with a capital letter: "Workout Day", not "day" or "workout".
- **App rule:** the UI explains itself. No page text tells the Owner how to use the UI. An empty state shows a title only ("No Programs yet"), and under it at most the name of the item that the title is about. A dialog body states consequences only.
- No sync failure is silent: Settings shows it.
- Cycles are calendar-free, so a Program never asks for a date.

## Components

Use the shared components in `src/lib/components/`, or add the new case to them; make no new sheet, button or confirm style.

### Buttons, icons and dialogs

- **App rule:** icons are outline icons, drawn by `Icon`, everywhere. This replaces the skill's advice to use filled icons, also in the app bar and the FAB.
- A pressed control, or one whose menu is open, shows a state layer: use the `.state-layer` class, or on a filled control its token `--state-pressed` over the fill, as `Fab` does.
- **App rule:** the second tap of a double tap never acts on what the first tap opened or uncovered: the same place takes no tap for 300 ms, also on the scrim (`guardSecondTap`). This narrows `bottom-sheet.md` rule 5 and `dialog-and-full-screen-form.md` rule 10.
- **App rule:** the two actions of a dialog differ in colour, where M3 uses one colour. An `accent` confirm has a `muted` dismiss. A `danger` confirm has an `accent` dismiss.
- **App rule:** inside a card or row, icon buttons may touch each other, and a text line that opens something may touch the control next to it, so that the card stays short. Filled controls keep the 8px gap. This replaces `touch-targets-and-accessibility.md` rule 2 there.

### Items and lists

- **App rule:** an item that other records can refer to (such as an Exercise) has one remove action: Delete when nothing refers to it, Archive when something does, Restore when it is Archived. Never show two remove actions or a disabled one; this replaces the skill's advice to show an unusable menu item disabled. It acts at once with Undo, the same in the swipe, every ⋮ menu and the item page (`src/lib/exercises/item-action.ts`).
- An item page's app bar holds Edit, then the remove action, as `IconButton`s, with no ⋮. Edit opens the full-screen edit dialog. The page itself has no Edit button. After a Delete the page goes back.
- An Archived item shows "Archived" under its name and has no Edit.
- **App rule:** in every list, a row keeps its leading and trailing elements (drag handle, letter label, ⋮) centred vertically, also when it is 88 dp or taller. This replaces the top alignment in `list-swipe-and-item-menu.md` rule 6.
- **App rule:** a drag handle is the last element of its row, after ⋮. By touch it drags only after a short hold, so a scroll never moves a row. This changes `list-swipe-and-item-menu.md` rule 10 and `reorder-and-selection-mode.md` rule 3.
- **App rule:** in a sheet, a delete is an icon button at the top right, away from the main button.
- Dividers go between list items only, never after the last item of a list or group.

### Selection

- A selected list item or filter chip shows it through its control or check mark, and optionally a selected container. Its label stays `ink`, because an `accent` label looks like a group name.
- **App rule:** `ButtonGroup` is M3's segmented button. This replaces "Do not build a segmented button" in `selection-controls.md` rule 4 and the shape change in rule 12; the rest of both rules stays.
- **App rule:** both Muscle sheets (radio buttons for the primary Muscle, checkboxes for the secondary) have a Done button. A tap only marks a Muscle. Done, or Enter on a primary Muscle, confirms and closes the sheet; every other way to close it changes nothing. For these sheets, this replaces the skill's advice on Done and close buttons, and on a full-screen dialog for a choice saved with a button.
- **App rule:** a short form that the Owner fills in many times in a row, while the page behind it still matters, is a bottom sheet (logging a Set). It opens at its whole height, so that its button stays in view. This replaces the start at half height or less in `bottom-sheet.md` rule 4, and the full-screen dialog in rule 8.
- **App rule (for now):** in a form saved with a button, a choice of one Program, Exercise or Muscle uses radio buttons, also with more than five options. With no known choice, none is marked and saving asks for one, because a pre-selected item could be saved by mistake. This replaces the five-option limit in `selection-controls.md` rule 3 and "pre-select one option" in rule 9. A filter or a setting follows the skill.

### Motion

- Time every motion with a token; in script, read it with `motionMs()`.
- Slide a new page in with `left`, not `transform`: a `transform` on `#page-scroll` would move its fixed children (the FAB, the snackbar) out of place. The FAB slides on its own, by `margin-right`.
