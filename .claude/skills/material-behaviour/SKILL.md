---
name: material-behaviour
description: How FitAlly UI behaves, per Material 3. Use when you design, prototype or change UI interaction: sheets, dialogs, deletes, undo, lists, swipe, menus, app bar, tabs, FAB, forms, search, back.
---

# Material behaviour

FitAlly **behaves** like Android with Material 3 (M3), but it has its **own look**. `DESIGN.md` holds the look (colors, type, shapes, motion) and the app-specific choices. These files hold the behaviour.

- Follow the latest M3 only (m3.material.io, including M3 Expressive). Where M3 conflicts with an earlier app choice, M3 wins.
- Build our own components in `src/lib/components/`. Use no component library.
- Each rule is "When X, do Y", with an M3 quote and URL. "M3 confirmed" means the quote supports the rule. "Unconfirmed in M3" means M3 is silent: then follow the **Our choice** line.
- When a question has no file here, read M3 with [refresh.md](refresh.md) and propose a new pattern file. Do not invent a rule.

## Patterns

- [bottom-sheet.md](bottom-sheet.md): when to use a sheet, how it opens and closes, no sheet on a sheet.
- [dialog-and-full-screen-form.md](dialog-and-full-screen-form.md): basic dialog vs full-screen dialog, Save, discard confirm, headlines.
- [delete-and-undo.md](delete-and-undo.md): delete at once with Undo, or confirm first.
- [snackbar.md](snackbar.md): one at a time, timing, actions, position.
- [list-swipe-and-item-menu.md](list-swipe-and-item-menu.md): swipe actions, ⋮ item menus, trailing actions.
- [app-bar-and-actions.md](app-bar-and-actions.md): app bar actions, overflow, toolbar.
- [rename-single-field.md](rename-single-field.md): rename one value.
- [back-navigation.md](back-navigation.md): what Back closes, predictive back, search back.
- [tabs-and-navigation-bar.md](tabs-and-navigation-bar.md): tabs, navigation bar, swipe between views.
- [fab-and-add.md](fab-and-add.md): FAB vs "+ Add …" row.
- [text-and-number-fields.md](text-and-number-fields.md): labels, suffixes, errors, numbers, +/− buttons.
- [chips-and-search.md](chips-and-search.md): filter chips and the search bar.
- [refresh.md](refresh.md): how to re-read the M3 text. Snapshot: 2026-12-17.
