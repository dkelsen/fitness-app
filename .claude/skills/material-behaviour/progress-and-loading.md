# Progress and loading

Show that work is under way. Sources: progress indicators <https://m3.material.io/components/progress-indicators/guidelines>, loading indicator <https://m3.material.io/components/loading-indicator/guidelines> (M3 Expressive).

App component: not built yet. FitAlly is local-first, so most reads are instant. Expect indicators mainly for sync, sign-in and import.

## Which indicator

1. **When you pick an indicator, go by the expected wait: under 200 ms show nothing, 200 ms to 5 s show a loading indicator, over 5 s show a progress indicator.** M3 confirmed.
   > "Instant (under 200ms): Display the content immediately"
   > "Short (between 200ms and 5s): Use a loading indicator"
   > "Long (over 5s): Use a progress indicator"

2. **When the wait is short and its length is unknown, use the loading indicator (M3 Expressive), not an indeterminate circular progress indicator.** M3 confirmed.
   > "Recommended as a replacement for indeterminate circular progress indicators"

3. **When the progress is known, use a determinate indicator that shows the true amount. When it is unknown, use an indeterminate one. When it becomes known, switch from indeterminate to determinate.** M3 confirmed.
   > "When using a determinate indicator, the indicator must accurately represent the progress of what it's measuring."
   > "As more information about a process becomes available, a progress indicator should change from indeterminate to determinate."

4. **When the process may later become determinate, start with an indeterminate progress indicator, not a loading indicator.** M3 confirmed.
   > "Don't transition a loading indicator into a progress indicator."

5. **When a process shows in more than one place, use the same indicator type everywhere.** M3 confirmed.
   > "A process should be represented by the same variant of progress indicator throughout the product."

6. **When many items load together, show one indicator for the group.** M3 confirmed.
   > "When multiple items are loading, use a single progress indicator to show progress for the group. Don't add progress indicators to every activity."

## Placement

7. **When a page or container loads, center the loading indicator in it. When more items load below content, put it in the empty space where they will appear.** M3 confirmed.
   > "When loading more items on a page with existing content, place the loading indicator in the empty space where the new content will appear. Avoid overlapping existing content."

8. **When a button starts an action that takes a few seconds, you may show the loading indicator inside the button.** M3 confirmed.
   > "Loading indicators can be placed within other components, such as buttons, to indicate that the action is ongoing"

9. **When a loading indicator sits over content, give it its circle container. On a plain surface, leave the container out.** M3 confirmed.
   > "The container should be visible when the loading indicator is placed over other content."

10. **When a linear indicator is used, put it on the edge of a container (such as under the app bar). Put a circular one in the center of an element.** M3 confirmed.
    > "Linear indicators are best when placed on the edge of a container."

11. **When a linear determinate track has less than 3:1 contrast with its surface, add the 4 dp stop dot at its end.** M3 confirmed.
    > "The stop indicator is required if the track has a contrast below 3:1 with its container or the surface behind the container."

12. **When the wait is very long, let the Owner leave the page while it runs.** M3 confirmed.
    > "If the wait is very long, consider allowing people to navigate away from the page while the process finishes up."

## Pull to refresh

13. **When content changes often from outside, pull to refresh may use the loading indicator, which must pass a threshold first.** M3 confirmed.
    > "To ensure intentional usage of the pull-to-refresh gesture, the loading indicator must pass a threshold before the app will refresh."

    **Our choice:** no pull to refresh. Data is local and sync runs on its own; the sync state shows with `Dot`.

## Our choices

- **Our choice:** no skeleton screens (grey placeholder shapes). Unconfirmed in M3. Local reads are fast enough to show content at once.
- **Our choice:** size the loading indicator 48 px by default (M3: "Loading indicators default to 48dp"), in the `accent` color.
