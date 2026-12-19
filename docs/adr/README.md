# Architecture decision records

Each file here records one decision that is hard to reverse, and why we made it. Number new files in order: `0001-…`, `0002-…`.

These rules are this repo's own. They add to the `domain-modeling` skill, which is installed from outside and is replaced when it updates. So keep them here, not in the skill.

## Changing an ADR

After an ADR's decision has been built, change the ADR only in one of these ways:

- **Supersede** when the decision itself changes. Write a new ADR. At the top of the old one, add `Superseded by [ADR-NNNN](NNNN-….md)`, and change nothing else in it.
- **Amend** when you only add to the decision: a detail, a consequence, or a rule that follows from it. Change the ADR itself, and make clear what is new:
  1. Above each new paragraph or section, put a line `_Added on YYYY-MM-DD, from [<issue title>](<link>):_`. For a changed sentence, say what changed and when, in the same way.
  2. Add a line to a `## History` section at the end of the ADR. Create the section if it is missing; its first line is the original version. Each line has the date, the change in one sentence, and the issue it came from.
- **Rewrite** when only the wording changes, not the decision. Add a History line that says so and names the commit with the old text.

Until its decision is built, an ADR can be edited freely, with no markers and no History.
