# Empty states

What a page shows when it has nothing to list. M3 has no empty-state guideline page. The only M3 text found is in the style guide <https://m3.material.io/foundations/content-design/style-guide> and canonical layouts <https://m3.material.io/foundations/layout/canonical-examples>. Most rules here are **Our choice**.

`EmptyCard` is the app component for an empty list: a dashed card with a title. `DESIGN.md` decides whether it also has text.

## Rules

1. **When a list has no items, show an `EmptyCard` where the list would be. Do not leave the page blank.** Unconfirmed in M3 as a rule. M3 shows an empty state in a list-detail layout:
   > "If no item is selected when a foldable opens, the detail pane displays an empty state"

   **Our choice.**

2. **When you write the empty text, use a calm tone with no exclamation mark.** M3 confirmed.
   > "Avoid using exclamation marks for empty states and common tasks. Save it for bigger accomplishments."

3. **When the page has a create action, keep that action in its normal place (FAB or "+ Add …" row) while the list is empty.** The empty card does not replace the action. **Our choice.** See `fab-and-add.md`.

4. **When search or filter chips leave no results, show a short "No results" line in the list area, and keep the search text and chips so the Owner can change them.** Not an `EmptyCard`: the list is not empty, only the view. **Our choice.** See `chips-and-search.md`.

5. **When a list is loading, show no empty state until loading ends.** An empty card that flashes before data arrives misleads. **Our choice.** See `progress-and-loading.md`.

6. **When the empty card has no action of its own, give it no button.** **Our choice.** One main action per screen stays in the `accent` color (see `DESIGN.md`).
