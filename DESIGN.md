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
- Button labels are verbs or the fixed labels in the interaction rules below ("Done", "Save", "Cancel").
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

Each rule is "When X, do Y". If a screen needs a different rule, change this file first.

### Sheets

1. Every sheet closes in three ways: Back, a tap on the scrim, and a drag down. ([HIG Sheets][hig-sheets], [M3 Bottom sheets][m3-sheets], [NN/g Bottom sheets][nng-sheets])
2. When a sheet is live (each change applies at once), it shows one "Done" at the top right and no Cancel. ([NN/g Bottom sheets][nng-sheets], [HIG Sheets][hig-sheets])
3. When a sheet is a draft (changes apply on Save), it shows Cancel and Save. If the Owner closes it with unsaved changes, ask "Discard changes?". ([HIG Sheets][hig-sheets], [M3 Dialogs][m3-dialogs])
4. Never open a sheet on top of a sheet. When a sheet needs a second step, show the step in the same sheet with a back "‹" at the top left. ([HIG Sheets][hig-sheets])

### Labels

5. One label has one meaning. ([HIG Alerts][hig-alerts])
   - "Done" closes a live sheet.
   - "Save" commits a draft.
   - "Cancel" leaves with no change.
   - "OK" is only for a message that asks nothing.

### Delete, Archive and confirms

6. When a delete is small and common, such as a Prescription (an Exercise row in a Workout Day), delete at once and show an Undo toast. See open decision C. ([HIG Alerts][hig-alerts], [M3 Snackbar][m3-snackbar], [NN/g Confirmation dialogs][nng-confirm])
7. When a delete also removes children or history (a Program, a Workout Day with Prescriptions, a library Exercise), ask first in a `MessageSheet` that names what is lost. ([NN/g Confirmation dialogs][nng-confirm], [HIG Action sheets][hig-action-sheets])
8. Reversible actions (Archive, Restore) never ask. ([HIG Alerts][hig-alerts])
9. A confirm has "Cancel" and a verb in the danger color, such as "Delete". Never use "Yes" or "OK" in a confirm. No button is the default. ([HIG Alerts][hig-alerts], [NN/g Confirmation dialogs][nng-confirm])
10. Destructive buttons use the `danger` color everywhere. ([HIG Action sheets][hig-action-sheets])

### Lists and item pages

11. A swipe left on a list row is only a shortcut. Each swipe action also exists as a visible control on the item's page or sheet. Put only secondary or destructive actions on a swipe. Do not put ✕ icons on rows. ([NN/g Contextual swipe][nng-swipe], [HIG Gestures][hig-gestures])
12. An item page has one main action in a fixed place near the thumb. Delete, Archive and Duplicate go in a "⋯" menu, the same on every page. ([HIG Toolbars][hig-toolbars], [HIG Pull-down buttons][hig-pull-down])
13. "+ Add …" is always the last row of its list.

### Edits

14. When the Owner edits a single plain value (a name, a number), edit it in place and apply it at once. When an edit needs validation or many fields, use a draft sheet (rule 3).

## Do's and Don'ts

- Do use one `accent` button per screen, for the main action.
- Do use `MessageSheet` for every confirm.
- Do not hard-code a color, a font or a radius. Use the tokens.
- Do not open a sheet from a sheet.
- Do not use "Yes", "No" or "OK" in a confirm.

## Open decisions

The Owner has not decided these yet. Do not treat them as rules. Ask before you build a screen that depends on one.

- A. In a draft sheet, does Save go at the top right (as in the HIG) or at the bottom near the thumb (as the app does today)?
- B. Is rename in place for every item, or only for Program and Workout Day names?
- C. Do small deletes use Undo? The app has no Undo today.

## Where the app differs today

- `Sheet` closes on Back and on a tap on the scrim. It does not close on a drag down yet (rule 1).
- The Exercise page shows Delete and Archive as buttons, not in a "⋯" menu (rule 12).

[hig-sheets]: https://developer.apple.com/design/human-interface-guidelines/sheets
[hig-alerts]: https://developer.apple.com/design/human-interface-guidelines/alerts
[hig-action-sheets]: https://developer.apple.com/design/human-interface-guidelines/action-sheets
[hig-gestures]: https://developer.apple.com/design/human-interface-guidelines/gestures
[hig-toolbars]: https://developer.apple.com/design/human-interface-guidelines/toolbars
[hig-pull-down]: https://developer.apple.com/design/human-interface-guidelines/pull-down-buttons
[m3-sheets]: https://m3.material.io/components/bottom-sheets/guidelines
[m3-dialogs]: https://m3.material.io/components/dialogs/guidelines
[m3-snackbar]: https://m3.material.io/components/snackbar/guidelines
[nng-sheets]: https://www.nngroup.com/articles/bottom-sheet/
[nng-confirm]: https://www.nngroup.com/articles/confirmation-dialog/
[nng-swipe]: https://www.nngroup.com/articles/contextual-swipe/
