# Progress and loading

Show that work is under way. Sources: [progress indicators] and [loading indicator] (M3 Expressive); the page follows each rule.

In a local-first app, most reads are instant.

## Which indicator

1. **When you pick an indicator, go by the expected wait: under 200 ms show nothing, 200 ms to 5 s show a loading indicator, over 5 s show a progress indicator.** [progress indicators] [loading indicator]

2. **When the wait is short and its length is unknown, use the loading indicator (M3 Expressive), not an indeterminate circular progress indicator.** [loading indicator]

3. **When the progress is known, use a determinate indicator that shows the true amount. When it is unknown, use an indeterminate one. When it becomes known, switch from indeterminate to determinate.** [progress indicators]

4. **When the process may later become determinate, start with an indeterminate progress indicator. Never turn a loading indicator into a progress indicator.** [loading indicator]

5. **When a process shows in more than one place, use the same indicator type everywhere.** [progress indicators]

6. **When many items load together, show one indicator for the group.** [progress indicators]

## Placement

7. **When a page or container loads, center the loading indicator in it. When more items load below content, put it in the empty space where they will appear, not over existing content.** [loading indicator]

8. **When a button starts an action that takes a few seconds, you may show the loading indicator inside the button.** [loading indicator]

9. **When a loading indicator sits over content, give it its circle container. On a plain surface, leave the container out.** [loading indicator]

10. **When a linear indicator is used, put it on the edge of a container (such as under the app bar). Put a circular one in the center of an element.** [progress indicators]

11. **When a linear determinate track has less than 3:1 contrast with its container or the surface behind it, add the 4 dp stop dot at its end.** [progress indicators]

12. **When the wait is very long, let the user leave the page while it runs.** [progress indicators]

## Pull to refresh

13. **When content changes often from outside, pull to refresh may use the loading indicator, which must pass a threshold before the app refreshes.** [loading indicator]

    **Our choice:** no pull to refresh when data is local and sync runs on its own. Show a sync problem with a badge (see `badges.md` rule 6).

## Our choices

- **Our choice:** no skeleton screens (grey placeholder shapes). Unconfirmed in M3. Local reads are fast enough to show content at once.
- **Our choice:** size the loading indicator 48 px, the M3 default, in the accent color.

[progress indicators]: https://m3.material.io/components/progress-indicators/guidelines
[loading indicator]: https://m3.material.io/components/loading-indicator/guidelines
