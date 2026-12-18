# UI components and navigation

The shared components and the history model follow Material 3 (M3), as `DESIGN.md` and the `material-behaviour` skill say. Some of their rules are our own choices, or work around a browser or SvelteKit quirk. This ADR records those rules and their reasons, so nobody "fixes" one by mistake. A rule that `DESIGN.md` or the skill already states is not repeated here.

## The history model

All moves between pages, and all sheets, go through `src/lib/navigation/navigation.ts`. So the browser's Back (the Android back gesture) always follows the same rules:

- Home is the root, level 0. The other top-level destinations (`src/lib/navigation/destinations.ts`) are one level above it, level 1.
- A pick in the navigation bar replaces level 1. So Back from any of them lands on Home.
- Deeper pages push one entry for each level: `/programs/a/b` is level 3. Reach them with ordinary links; SvelteKit pushes an entry for each.
- A sheet, a dialog or a menu pushes one entry on top of its page, so Back closes it. One can open on top of another (a sheet over a full-screen dialog). Each has its own entry, and Back closes the topmost first.
- Home is always the first history entry of the app, so Back from Home leaves the app.

The level of a page is the number of segments in its path. The open surfaces are in `page.state.sheets` (typed in `src/app.d.ts`), the topmost last.

## Opening at a sub-page starts at Home, then climbs

The app can open at a page other than Home: from a link, at a missing page, or on the return from Google's sign-in. Then the app first puts Home, and each level between, under that page. So Back still works as the history model says.

- `startAtHome` in `navigation.ts` runs once, before the app starts (`src/hooks.client.ts`), so the router takes this entry as Home's. A new history entry has no state. A reload, or a Back into the app, keeps its state and the entries below it. So only an app that opens on a new entry at a page that is not Home (a missing page too) starts on Home.
- `climbToOpenedPage` then goes up to the opened page. `src/routes/+layout.svelte` calls it.
- Each page change moves as M3 says: a fade through between destinations, and a slide when the Owner goes deeper or back (`src/lib/navigation/transition.ts`). During the climb the Owner did not move, so the layout (`climbing`) plays no motion, and the page takes taps at once.

## Leaving the app replaces Home's entry

`leaveAppFor` in `navigation.ts` leaves the app for another site, such as Google's sign-in page, from Home's entry. The other site takes Home's place in history. So the app that comes back opens with a fresh history, and Back from it does not return to the other site.

Firefox adds a new entry, instead of replacing one, when the replace starts in the same task as the Back. So `leaveAppFor` starts the replace in the next task.

## Leaving sheets always goes back

`goToPage` in `navigation.ts` always leaves the entries of open sheets by going back. Do not replace the entry. A replace confuses SvelteKit: it then treats a later Back onto the page below as a shallow (state-only) change.

## Back on a full-screen dialog with unsaved changes

With unsaved changes, ✕ and Back on a full-screen dialog ask "Discard changes?" first. But Back removes the dialog before it can ask. So `FullScreenDialog.svelte` calls its `keep` prop to keep the values of the form, then calls `reopenWithConfirm` (`navigation.ts`). That opens the dialog again with the confirm on top, as two entries, so Back from the confirm returns to the dialog.

In `ExerciseDialog.svelte`, `keep` reads the values from the dialog's state itself, because it runs after the dialog is gone.

## A pick in the navigation bar never reopens search

A page can reopen a surface on Back: Back from the page of a search result opens search again with the same text, because the history entry keeps the text (`page.state.search`). A pick in the navigation bar must show the page as it starts instead, without search.

`cameByMenuTo` in `navigation.ts` tells the two apart: it says if the app landed on a path from the menu, not by Back. It answers once, then clears the answer. The first `$effect` in `src/lib/exercises/ExerciseSearch.svelte` uses it. After such a pick, the search text is gone from the entry: Back from Home and then forward shows no search.

When Back from a result reopens search, the results show and the keyboard stays down.

## A catch-all route keeps unknown URLs inside the app

`src/routes/[...missing]/+page.ts` matches every URL that no page matches. Without it, SvelteKit loads an unknown URL as a new document (it could be a server route), and that breaks the history model. With it, the app stays loaded and shows its error page. Server routes (`/api/...`) still answer requests from outside the app.

## The list of destinations

`src/lib/navigation/destinations.ts` is the one list of top-level destinations. The navigation bar, the back rules (`navigation.ts`) and the page titles all read it, and nothing else names them. Add, remove or reorder a destination there, and every part follows. The navigation bar takes three to five destinations (`tabs-and-navigation-bar.md`). A sixth goes in a hub page or in the top app bar.

## Route param matchers import nothing

SvelteKit loads `src/params.ts` with Node at build time. So it imports only a `.ts` file that has no imports of its own. Its `muscleGroup` matcher accepts only a Muscle Group's path segment, such as `shoulders`, so that segment never reads as an Exercise id.

## The "can't sync" dot

`src/lib/sync/status.ts` decides what Settings ("Account & sync") and the navigation bar show for the sync status. Its functions are pure, so the words and the rules are tested there; the components only place them.

- `alertLine` gives the line that asks the Owner to act, or nothing when sync needs nothing. "Sign in to sync" shows when the Device is signed out, or the server refused the Auth Session (it expired) or the account. Signing in comes first, whatever the last sync did. "Sync stopped because of an error" shows when the last sync failed in a way it does not expect.
- `showsDot` says if Settings in the navigation bar shows a red dot: changes are waiting and cannot go up until the Owner acts (signs in, or sees the error).
- Only being offline asks for nothing and shows no dot: sync tries again by itself, and the changes go up by themselves.

In the navigation bar, the dot is on Settings, the way to the line that says why. `NavBar.svelte` (`flagged`) hides the dot while the Owner is on Settings: there the dot marks the line that says why, and nothing else.

## The shell's shared sizes

The shell's shared sizes are CSS variables in `:root` of `src/lib/styles/global.css`. `AppShell`, `Scaffold`, `TopAppBar` and `NavBar` place themselves from these, never from their own numbers.

- The safe areas (`--safe-top` and the others) are the parts of the screen that a notch or the home indicator covers. `src/app.html` asks for `viewport-fit=cover`, so the app draws edge to edge. `AppShell` keeps the page and the navigation bar clear of the left and right safe areas.
- `--nav-height` is the navigation bar with the bottom safe area. A FAB, a snackbar and a menu near the bottom sit above it.
- `--top-bar-height` is the row of the top app bar, without the top safe area.
- `--page-margin` is M3's 24px at each side of the content. The search app bar, a sheet and a full-screen dialog use it too, so all content lines up.
- `--fab-room` is the space at the end of a page with a FAB, so the FAB covers no last row.

## The page frame

`src/lib/components/Scaffold.svelte` is the frame of every page, inside `AppShell`: `<main>` with the top app bar and the content, then an optional FAB. The top app bar belongs to the page, so it is inside `<main>` with the content. With a FAB, the content leaves room at its end. The `inert` prop takes the bar and the content out of reach while a full-screen surface (focused search) is on top.

## The top app bar

`src/lib/components/TopAppBar.svelte` draws the M3 Expressive app bars in our look (`app-bar-and-actions.md`). `Scaffold` picks one of three kinds from what the page passes:

- `small`, on a top-level page (no `back`): one 64px row, with the title (the page's `h1`) at the left and the actions at the right. No empty row above the title.
- `medium`, on a sub-page (`back`): the row holds ← and the actions. The headline (the `h1`, up to two lines, with an optional subtitle) is under the row. When the headline scrolls under the row, the row shows the title small, and stays small until the headline is back at the top of the page.
- `search` (`search` set, on a page where search is key, `searchAppBar` in `ExerciseSearch.svelte`): the search bar is the bar itself, with ← before it on a sub-page and the actions after it. The title is the `h1` for screen readers only: the search hint and the navigation bar name the page.

The row stays at the top while the page scrolls. It starts in the page's background colour and fills with the surface container colour, with no shadow, once the page scrolls (`app-bar-and-actions.md`: "fill with a contrasting color on scroll"). We chose `--surface-container` in `src/lib/styles/tokens.css` so that it stands out from `--bg` as much as M3's dark surface container does from its surface: 1.14:1.

## Search app bar and search view sizes

- The search app bar (`.row.search` in `TopAppBar.svelte`) is M3's 56px search bar, with M3's 24px unfocused margin above it and at each side. That margin is the page margin, so the bar lines up with the content. Under the bar, 16px there and 8px in `.top` give the content 24px of room.
- ← and the actions keep their icon 24px from the edge of the screen, so each 48px button starts 12px in.
- Focused search opens M3's full-screen search view (`src/lib/components/SearchView.svelte`, `.bar`): a flat header at the place of the search app bar, with ← and the text where the bar's search icon and hint were, and a divider under it. The bar is 24px in from the top and sides, and its icon 16px into it. The 48px ← centres its icon there, so the ← starts 28px in.
- In the search view, the caret shows focus. A field always matches `:focus-visible`, so the outline shows only when Tab brought focus to the field (the `tabbed` state). This is the app's keyboard focus style. After a tap, the field has no outline.

## The Exercise search page

`src/lib/exercises/ExerciseSearch.svelte` is a page of Exercises with M3 search and, where adding makes sense, a FAB. `DESIGN.md` interaction rules 1 and 5 give its main rules. These details are not there:

- A tap on the search bar opens search full screen. Back, ← and Esc close it.
- Typing searches every Exercise by name. It finds abbreviations, prefixes and names with one typo, best first: the page's own matches, then other Exercises that are not Archived ("Elsewhere"), then Archived ones.
- "Add “…”" shows unless an Exercise has the typed name: as the empty state when nothing matches, else as the last row.
- The FAB ("Add Exercise") opens the add dialog empty, and the dialog grows out of the FAB. After a save, the page of the new Exercise opens.
- One live region (`role="status"`) gives both the count and the one "No Exercise matches" message.

## The full-screen dialog

`src/lib/components/FullScreenDialog.svelte` is the full-screen dialog for a create or edit form. It follows `dialog-and-full-screen-form.md`. Points for the code:

- Open it with `openSheet(name)`, and render it while `isSheetOpen(name)`. Then a sheet can open on top of it.
- Focus moves into it and Tab stays inside. Esc acts as ✕.
- Save is never disabled: the form shows its errors on Save.
- Opened from a FAB, pass the FAB's box as `from`: the dialog grows out of it (a container transform) and does not slide up. `grows` is fixed at mount, because a later change must not start the slide.

## The Exercise add and edit dialog

`src/lib/exercises/ExerciseDialog.svelte` is the full-screen add and edit dialog: a name, Logged as, a required primary Muscle and optional secondary Muscles.

- On Save, each missing or wrong field shows its error under it. A name that another Exercise already has shows its error at once.
- When adding, "Already have it?" shows close matches while the Owner types the name. It warns, but never blocks.
- When editing, the dialog starts from the stored name (see [ADR 0004](0004-exercise-library-details.md)). When editing an Exercise with logged Sets, Logged as is fixed and not shown.
- Each Muscle row opens a sheet of Muscles on top of the dialog, grouped by Muscle Group.
- The dialog copies its start values (`start`) once. This is safe because the dialog is mounted again each time it opens.
- `confirmPrimary`: a tap on the radio of a primary Muscle closes the sheet, because one pick is the whole choice. The arrow keys only move the choice: their click has no pointer (`detail` 0), so the sheet stays open. Then the keyboard can look through the list first and confirm with Space or Enter.

## Muscle sheet controls

In the Muscle sheets of `ExerciseDialog.svelte`:

- A disabled Muscle (`.m.off`, such as the primary Muscle in the secondary sheet) is M3 disabled: the text and the control in on-surface at 38%.
- A Muscle Group subheader has its own colour.
- The controls (`.m input`) have our own look: a ring for a radio and a rounded box for a checkbox. `DESIGN.md` interaction rule 9 gives the colour rule.

## Bottom sheets

`src/lib/components/Sheet.svelte`:

- A swipe down closes a sheet as Back would. A dialog under the sheet stays, with its changes.
- A sheet taller than half the screen opens at half height. A tap on the drag handle first expands it.
- A sheet moves on the 500ms spatial spring (`--motion-spatial-default` in `tokens.css`).

## Swipe rows have no transform at rest

`src/lib/components/SwipeRow.svelte` sets no `transform` on the front of the row (`.front`) while the row is at rest. A transform would trap the ⋮ menu (`position: fixed`) inside the row.

## Script reads motion durations from the CSS tokens

The motion tokens in `src/lib/styles/tokens.css` are M3's standard springs as CSS curves (`motion-and-transitions.md` rule 9). Spatial curves move things: position, size and corners. Effects curves change colour or opacity, with no overshoot.

`motionMs` in `src/lib/components/motion.ts` reads a motion token, such as `--motion-exit-duration`, in milliseconds. So script waits as long as the CSS animates. With reduced motion, it gives the duration of the reduced-motion fade.

## The FAB is 56px

The FAB is M3's 56px FAB, not the 80px medium FAB that M3 recommends most. This is an App rule: the Owner chose it.

## Whole-pixel line height on the Exercises page

In `src/routes/exercises/+page.svelte`, `.big a` has `line-height: 39px`, a whole number of pixels. So the rows below it also land on whole pixels.

## The confirm button is last in tab order

In a basic dialog, such as the sign-out dialog in `src/routes/settings/+page.svelte` (`BasicDialog`), Tab stays inside the dialog and goes Cancel, then the confirm (Sign out), then Cancel again. The confirm is last.
