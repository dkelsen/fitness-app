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

| Token               | Use                                                                                                                                                                                                                                                             |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bg`                | Page background, list rows, and the top app bar at the top of the page.                                                                                                                                                                                         |
| `surface`           | Cards, fields and pills on the page.                                                                                                                                                                                                                            |
| `surface-container` | The top app bar once the page scrolls under it.                                                                                                                                                                                                                 |
| `raised`            | Sheets, dialogs, menus, the snackbar and the search bar.                                                                                                                                                                                                        |
| `scrim`             | Dims the page behind a sheet or dialog.                                                                                                                                                                                                                         |
| `muted`             | Secondary text, labels, lead lines, the sheet drag handle.                                                                                                                                                                                                      |
| `dim`               | Disabled or Archived items. Never for text or a control that must be seen.                                                                                                                                                                                      |
| `accent`            | What the Owner can do, with one filled button per screen for the main action. What is selected or on now. The name of a group or section. A linked Superset (its link icon). Never a letter label, a count, "Next" or a logged Set: these are `muted` or `ink`. |
| `danger`            | Actions that lose or end something: the confirm button, a destructive ⋮ menu item, and the background of a destructive swipe. Also errors, such as a field error, and the dot for a sync problem. Nothing else, and not an app bar icon.                        |
| `danger-soft`       | **App rule:** Delete in the app bar of an item page. M3 makes app bar icons neutral; Edit, Archive and Restore stay `ink`.                                                                                                                                      |

- Use the custom properties (`var(--accent)`). Hard-code no colour.
- Sign out is not `danger`: the data stays on the Device.
- Clear in the Log sheet is not `danger`: the snackbar offers Undo.
- Use no shadows. Depth comes from `bg`, then `surface`, then `raised`.

## Typography

- Numbers and small labels use the monospace `--font-num`, so that columns of weights and reps line up.
- A page has one title: the `TopAppBar` `h1`. Home, Programs, Exercises, History and Settings don't show it, because the navigation bar names them; screen readers still get the `h1`. Every other page shows it. A `.lead` line may follow it at the top of the content with a fact about the page, such as a count.

## Layout

- Each page renders one `Scaffold` and sets no outer padding or height of its own.
- Page sides use `--page-margin`, also in sheets, full-screen dialogs, the search bar and the search view. Leave 28px (`lg`) between sections, and 8px or 12px (`xs`, `sm`) between items in a row or stack.
- Place anything from the shell variables in `global.css`, never from a fixed number.
- A sub-page's search bar sits at the top of its content, right under the top app bar.
- Main actions other than the FAB go near the bottom, where the thumb is. A page's one main button goes in the `footer` of `Scaffold`, which stays at the bottom of the screen.
- **App rule:** Finish on the logging page is not in the `footer`. It comes 28px under the last card, because the Owner needs it only after the last Set. It has a `surface` fill while Sets are missing, and an `accent` fill when all Sets are logged.
- **App rule:** Home's main button ("Start a Cycle" or "New Program") is not in the `footer`. It comes right under the card.
- **App rule:** the FAB is M3's 56px FAB, not the 80px medium FAB that M3 recommends most (`fab-and-add.md` rule 3).
- **App rule:** the FAB comes after the page content (`main`) in focus order. This replaces the first half of `fab-and-add.md` rule 11. `scroll-padding-bottom` in `AppShell` keeps a focused item out from under the FAB.

## Navigation

- Every sub-page has ←, which does what system Back does. A top-level page has no leading button.
- The Cycle Day page and the logging page show no navigation bar (`showsNavBar` in `src/lib/navigation/destinations.ts`). ← goes back to Home.
- **App rule:** while a Lifting Session is in progress, Programs, Exercises, History and Settings show a 48px bar above the navigation bar, such as "Push in progress" with Resume (`ResumeBar`). Their sub-pages don't. The whole bar is one button. A long name wraps to two lines, then ends in "…" before "in progress". The FAB, the snackbar and the menus stay above the bar. Home and the page of the Cycle Day in progress show Resume in their own place. This replaces "show no toolbar" with a navigation bar in `tabs-and-navigation-bar.md` rule 9 and `app-bar-and-actions.md` rule 19. Back from the logging page then goes to Home.
- Only `src/lib/navigation/destinations.ts` names the top-level destinations. A destination with several features is a hub page that links to its sub-pages, as Exercises does.
- Open and close a sheet or dialog with `openSheet()` and `closeSheet()` (`src/lib/navigation/navigation.ts`). They put it in the browser history, so Back closes it.
- A global action that is no destination, such as an account, is a trailing `IconButton` on the top-level pages.
- Back from a search result's page opens search again with the same text. With no exact match, search offers "Add “…”", which opens the add form with the name filled in.
- **App rule:** where a page must have both tabs and swipeable rows, the row wins and the Owner taps a tab to change tabs (`tabs-and-navigation-bar.md` rule 12).

## Voice & Content

- Use the `GLOSSARY.md` terms with a capital letter: "Workout Day", not "day" or "workout".
- **App rule:** the UI explains itself. No page text tells the Owner how to use the UI. An empty state shows a title only ("No Programs yet"). "Cycle finished" on Home also names the Program. A dialog body states consequences only.
- No sync failure is silent: Settings shows it.
- Cycles are calendar-free, so a Program never asks for a date. A date picker may only change the date of a logged session in History, or filter History by a date range.

## Components

Use the shared components in `src/lib/components/`, or add the new case to them; make no new sheet, button or confirm style.

### Buttons, icons and dialogs

- **App rule:** icons are outline icons, drawn by `Icon`, everywhere. This replaces the skill's advice to use filled icons, also in the app bar and the FAB.
- A pressed control, or one whose menu is open, shows a state layer: use the `.state-layer` class, or on a filled control its token `--state-pressed` over the fill, as `Fab` does.
- **App rule:** when a tap opens a page, a sheet, a dialog or a menu, a second tap at the same place in the first 300 ms does nothing, also on the scrim (`guardSecondTap`). It is the rest of a double tap. A tap somewhere else on the scrim closes at once. This narrows `bottom-sheet.md` rule 5 and `dialog-and-full-screen-form.md` rule 10. A menu item acts once per opening.
- **App rule:** the two actions of a dialog differ in colour, where M3 uses one colour. An `accent` confirm, for the normal next step, has a `muted` dismiss. A `danger` confirm, for an action that loses or ends something (Discard, ending a Cycle, finishing with Sets missing), has an `accent` dismiss.
- "End Cycle" in the ⋮ menu is neutral, because it only opens a question. The confirm button of that question is `danger`.
- **App rule:** two icon buttons side by side keep their 48px tap areas, without the 8px gap between them. The same goes for the line with the Exercise Note next to a Set box or a button. This replaces `touch-targets-and-accessibility.md` rule 2 there, so that a card stays short.

### Items and lists

- **App rule:** an item that other records can refer to (such as an Exercise) has one remove action: Delete when nothing refers to it, Archive when something does, Restore when it is Archived. Never show two remove actions or a disabled one; this replaces the skill's advice to show an unusable menu item disabled. It acts at once with Undo, the same in the swipe, every ⋮ menu and the item page (`src/lib/exercises/item-action.ts`).
- An item page's app bar holds Edit, then the remove action, as `IconButton`s, with no ⋮. Edit opens the full-screen edit dialog. The page itself has no Edit button. After a Delete the page goes back.
- An Archived item shows "Archived" under its name and has no Edit.
- **App rule:** in every list, a row keeps its leading and trailing elements (drag handle, letter label, ⋮) centred vertically, also when it is 88 dp or taller. This replaces the top alignment in `list-swipe-and-item-menu.md` rule 6.
- Dividers go between list items only, never after the last item of a list or group.

### Selection

- A selected filter chip has an `accent` check mark. Its label is `ink`.
- A selected list item shows it through its control, and optionally a selected container. Its label stays `ink`, because an `accent` label looks like a group name.
- **App rule:** `ButtonGroup` is M3's segmented button. This replaces "Do not build a segmented button" in `selection-controls.md` rule 4 and the shape change in rule 12; the rest of both rules stays.
- **App rule:** both Muscle sheets (radio buttons for the primary Muscle, checkboxes for the secondary) have a Done button. A tap only marks a Muscle. Done, or Enter on a primary Muscle, confirms and closes the sheet; every other way to close it changes nothing. For these sheets, this replaces the skill's advice on Done and close buttons, on a full-screen dialog for a choice saved with a button, and on the five-option limit for radio buttons.
- **App rule:** in New Exercise, the primary Muscle starts empty ("Pick one") and Save asks for one, because a pre-selected Muscle could be saved by mistake. This replaces "pre-select one option" in `selection-controls.md` rule 9.
- **App rule:** the sheet that logs a Set is a bottom sheet, although it has a form that needs the keyboard, because the Owner logs many Sets and still sees the Exercise cards behind it. It opens at its whole height, so that its Log button stays in view. This replaces the start at half height or less in `bottom-sheet.md` rule 4, and the full-screen dialog in rule 8.
- **App rule:** "Start a Cycle" shows every Program as a radio button, also when there are more than five. This replaces the five-option limit in `selection-controls.md` rule 3 for now.
- **App rule:** "Swap Exercise" uses the Exercise picker with radio buttons, also with more than five Exercises. A tap only marks an Exercise, and Swap confirms. This replaces the five-option limit in `selection-controls.md` rule 3.

### Motion

- Time every motion with a token; in script, read it with `motionMs()`.
- Uncover a layer that opens with `mask`, not `clip-path`: a browser gives a tap on a clipped control to what is behind it, also when the user already sees the control.
- Slide a new page in with `left`, not `transform`: a `transform` on `#page-scroll` would move its fixed children (the FAB, the snackbar) out of place. The FAB slides on its own, by `margin-right`.
