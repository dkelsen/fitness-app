---
name: material-behaviour
description: "How the app's UI behaves, per Material 3. Use when you design, prototype or change UI interaction: sheets, dialogs, deletes, undo, lists, swipe, reorder, menus, selects, app bar, navigation, tabs, FAB, forms, pickers, selection controls, sliders, loading, motion, empty states, tooltips, badges, accessibility, back."
---

# Material behaviour

The app **behaves** like Android with Material 3 (M3), but it has its **own look**. `DESIGN.md` holds the look (colors, type, shapes, motion), the app components and the app-specific domain rules. These files hold the behaviour: general rules that stay true whatever the app has built.

- Follow the latest M3 only (m3.material.io, including M3 Expressive). Where `DESIGN.md` and these files disagree, `DESIGN.md` wins. M3 wins over any app choice that `DESIGN.md` does not record.
- Build our own components. Use no component library.
- Each rule is "When X, do Y", in our own words. An unmarked rule is confirmed by the M3 page linked at the rule, its section or the top of the file; read that page when a rule is unclear or disputed. "Unconfirmed in M3" means M3 is silent: then follow the **Our choice** line. An **Our choice** line exists only where M3 is silent.
- When a question has no file here, read M3 with [refresh.md](refresh.md) and propose a new pattern file. Do not invent a rule.

## Patterns

- [bottom-sheet.md](bottom-sheet.md): when to use a sheet, how it opens and closes, no sheet on a sheet.
- [dialog-and-full-screen-form.md](dialog-and-full-screen-form.md): basic dialog vs full-screen dialog, Save, discard confirm, headlines.
- [delete-and-undo.md](delete-and-undo.md): delete at once with Undo, or confirm first.
- [snackbar.md](snackbar.md): one at a time, timing, actions, position.
- [list-swipe-and-item-menu.md](list-swipe-and-item-menu.md): list row layout, trailing text and actions, ⋮ item menus, swipe actions.
- [app-bar-and-actions.md](app-bar-and-actions.md): which app bar (small, flexible, search), headline, leading button, actions, scroll, toolbar.
- [rename-single-field.md](rename-single-field.md): rename one value.
- [back-navigation.md](back-navigation.md): what Back closes, predictive back, search back.
- [tabs-and-navigation-bar.md](tabs-and-navigation-bar.md): navigation bar, tabs, swipe between views.
- [fab-and-add.md](fab-and-add.md): FAB size and use, extended FAB, "+ Add …" row.
- [text-and-number-fields.md](text-and-number-fields.md): labels, suffixes, errors, numbers, +/− buttons.
- [chips-and-search.md](chips-and-search.md): filter chips and the search bar.
- [selection-controls.md](selection-controls.md): switch vs checkbox vs radio vs connected button group.
- [menus-and-selects.md](menus-and-selects.md): menus, selects, disabled items, placement, closing.
- [reorder-and-selection-mode.md](reorder-and-selection-mode.md): drag to reorder, long-press selection mode.
- [progress-and-loading.md](progress-and-loading.md): which indicator for which wait, placement.
- [touch-targets-and-accessibility.md](touch-targets-and-accessibility.md): 48 px targets, labels, focus, contrast.
- [motion-and-transitions.md](motion-and-transitions.md): which transition, curves, reduced motion.
- [empty-states.md](empty-states.md): what an empty list shows.
- [date-and-time-pickers.md](date-and-time-pickers.md): date, range and time entry.
- [sliders.md](sliders.md): slider vs number field, steps, keyboard.
- [carousel.md](carousel.md): sideways-scrolling visual items (unlikely here).
- [navigation-drawer-and-rail.md](navigation-drawer-and-rail.md): navigation bar on phones, rail on wide screens.
- [side-sheets.md](side-sheets.md): side panels on wide screens (unlikely here).
- [tooltips.md](tooltips.md): labels for icon buttons on long press or hover.
- [badges.md](badges.md): dots and counts on icons.
- [refresh.md](refresh.md): how to re-read the M3 text. Snapshot: 2026-12-17.
