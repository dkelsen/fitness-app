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
  sheet-grab:
    backgroundColor: '{colors.dim}'
    rounded: 2px
    width: 40px
    height: 4px
  empty-card:
    textColor: '{colors.muted}'
    rounded: '{rounded.md}'
    padding: 28px 20px
---

# FitAlly design

This file tells people and coding agents how FitAlly looks and how it behaves. The tokens in the front matter copy `src/lib/styles/tokens.css` and the shared components. If the two differ, the code is correct and this file must change. Domain terms (Program, Workout Day, Exercise, Prescription, Superset, Cycle, Archived) have the meanings in `GLOSSARY.md`.

## Overview

FitAlly is a workout tracker for one Owner, used on a phone, often mid-workout. It is dark only. The look is calm and dense: grey text on near-black, one lime accent for the main action, and red only for destructive actions. Numbers and small labels use a monospace font so that columns of weights and reps line up.

## Colors

Use the custom properties (`var(--accent)`), never a hard-coded color.

| Token        | Use                                                                                    |
| ------------ | -------------------------------------------------------------------------------------- |
| `primary`    | The brand key color for design tools. The same lime as `accent`. Code uses `--accent`. |
| `bg`         | The page background.                                                                   |
| `surface`    | Cards and rows that sit on the page.                                                   |
| `raised`     | Sheets and other layers above the page.                                                |
| `ink`        | Main text.                                                                             |
| `muted`      | Secondary text, labels, lead lines.                                                    |
| `dim`        | Disabled or Archived items, the sheet grab handle.                                     |
| `line`       | Borders and dividers (the `divider` component: a 1px line).                            |
| `accent`     | The one main action on a screen. Lime.                                                 |
| `accent-ink` | Text on an `accent` background.                                                        |
| `danger`     | Destructive actions and the red "cannot sync" dot.                                     |
| `scrim`      | The dimmed page behind a sheet (`#000a` in `Sheet.svelte`).                            |

## Typography

- Space Grotesk (`--font-ui`) is for all text.
- JetBrains Mono (`--font-num`) is for numbers and for small uppercase labels (the `.label` class).
- A page has one `title` (34px, bold). A `.lead` line in `muted` can follow it.
- Body text is 16px with a line height of 1.4.

## Layout

- Mobile first. Design for one hand and a phone held upright.
- Pages have 20px of space at the sides. Sections have 28px between them.
- Items in a row or stack have 8px or 12px between them.
- The bottom bar (`BottomBar.svelte`) is on every page. The ≡ menu button is always at its left.
- Main actions go near the bottom, where the thumb is.

## Elevation & Depth

There are no shadows. Depth comes from the background color: `bg`, then `surface`, then `raised`. A sheet also dims the page behind it with `scrim`.

## Shapes

- Buttons, cards and inputs use `--radius` (6px).
- A sheet has 12px corners at the top and square corners at the bottom.
- An empty state is a card with a dashed `line` border (`EmptyCard.svelte`).

## Motion

- A sheet slides up in 180ms (ease-out). Its scrim fades in over 150ms.
- Keep motion short. Motion shows where a layer comes from. It does not decorate.

## Voice & Content

- Use the terms in `GLOSSARY.md`, with a capital letter: "Workout Day", not "day" or "workout".
- Button labels are verbs that say what happens ("Save", "Delete", "Rename"). "Cancel" leaves with no change.
- A confirm title is a question that names the item: "Delete Bench Press?". The text under it says what is lost.

## Components

Shared components are in `src/lib/components/`.

| Component      | What it is                                                                                                                                |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `Sheet`        | A panel that slides up from the bottom over a dimmed page. Open it with `openSheet(name)`.                                                |
| `MessageSheet` | A `Sheet` with a title, a short text and right-aligned buttons. Use it for every confirm. Add the class `danger` to a destructive button. |
| `MenuSheet`    | The ≡ menu: Home, Programs, Exercises, History, then Settings.                                                                            |
| `BottomBar`    | The bar at the bottom of every page: ≡ and the page title.                                                                                |
| `EmptyCard`    | The dashed card that a page shows when its list is empty.                                                                                 |
| `Dot`          | The red dot: changes cannot sync until the Owner acts.                                                                                    |
| `settings/*`   | `Group`, `Row`, `Pill` and `WideButton` for the Settings page and the error page.                                                         |

Do not make a new sheet, button or confirm style. Use these components, or add the new case to them.

## Interaction rules

Behaviour follows Material 3 (M3); see `.claude/skills/material-behaviour/`. FitAlly behaves like Android with M3 but keeps its own look (this file). Where M3 conflicts with an earlier app choice, M3 wins. Build our own components; use no component library.

These are the app's own choices where M3 is silent, and the rules that changed from earlier app choices:

1. Create and edit forms with unsaved changes use a full-screen dialog: ✕ at the top left, a verb such as "Save" at the top right, and a "Discard changes?" confirm when the Owner closes it with changes. ([M3 Dialogs][m3-dialogs])
2. Rename of one value uses a basic dialog with one text field, "Cancel" and "Rename". An edit with many fields uses a full-screen dialog. ([M3 Dialogs][m3-dialogs])
3. When a delete can be undone in the app, delete at once and show a snackbar with "Undo". The snackbar stays until the Owner acts on it or closes it. Ask first in a confirm only when the delete cannot be undone. ([M3 Snackbar][m3-snackbar], [M3 Dialogs][m3-dialogs])
4. A bottom sheet closes on an action in it, a tap on the scrim, a swipe down and Back. A sheet that is not full height has no "Done" and no close button. Never open a sheet on top of a sheet; a second step shows in the same sheet with a back control at the top left. ([M3 Bottom sheets][m3-sheets])
5. A confirm button is a verb that says what happens ("Save", "Delete"), never "Done", "OK" or "Yes", and is never disabled. A headline is a clear question that names the item: "Delete Bench Press?", never "Are you sure?". ([M3 Dialogs][m3-dialogs])
6. Item actions (Delete, Archive, Duplicate) go in a ⋮ menu. The app bar has one page action, two at most. Every swipe action also exists in that menu. ([M3 App bars][m3-app-bars], [M3 Lists][m3-lists], [M3 Menus][m3-menus])
7. "+ Add …" is the last row of a list for adding items within it. A FAB is only for the screen's single main create action. ([M3 FAB][m3-fab])
8. Back closes the topmost temporary surface (menu, sheet, dialog, search) before it leaves the page. A snackbar does not take Back.
9. A number field is a tappable text field with the numeric keyboard and a unit suffix. − and + buttons may sit beside it as a shortcut, never as the only way. ([M3 Text fields][m3-text-fields])
10. Destructive buttons use the `danger` color.

## Do's and Don'ts

- Do use one `accent` button per screen, for the main action.
- Do use `MessageSheet` for every confirm until a dialog component exists.
- Do not hard-code a color, a font or a radius. Use the tokens.
- Do not open a sheet from a sheet.
- Do not use "Yes", "No", "OK" or "Done" on a confirm button.

## Where the app differs today

These gaps break the M3 behaviour above. Fix them when you work on the screen.

- `Sheet` closes on Back and on a tap on the scrim. It does not close on a swipe down, and it has no focusable drag handle (rule 4).
- `AddExerciseSheet` is a create and edit form in a sheet, with Save at the bottom. Save is disabled until the form is valid. It should be a full-screen dialog with Save always enabled (rules 1 and 5). Its muscle step closes with "Done" (rule 4), and its name field has a placeholder but no visible label.
- The Exercise page shows Delete and Archive as buttons on the page, not in a ⋮ menu (rule 6).
- There is no snackbar and no Undo (rule 3).

[m3-sheets]: https://m3.material.io/components/bottom-sheets/guidelines
[m3-dialogs]: https://m3.material.io/components/dialogs/guidelines
[m3-snackbar]: https://m3.material.io/components/snackbar/guidelines
[m3-app-bars]: https://m3.material.io/components/app-bars/guidelines
[m3-lists]: https://m3.material.io/components/lists/guidelines
[m3-menus]: https://m3.material.io/components/menus/guidelines
[m3-fab]: https://m3.material.io/components/floating-action-button/guidelines
[m3-text-fields]: https://m3.material.io/components/text-fields/guidelines
