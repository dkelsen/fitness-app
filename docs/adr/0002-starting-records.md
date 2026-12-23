# Starting records

Status: Accepted, 2026-12-15.

## Context

Some records ship with the app, such as the starter Exercises. Every device has them before it syncs. Sync works as [ADR 0001](0001-local-first-sync.md) says: the later change to a field wins.

## Decision

- Starting records have fixed ids, the same on every device.
- They are never written to the log.
- A device treats each field of a starting record as if a change with the lowest possible clock had set it. So any real change wins over a starting value, and an edit, archive or delete of a starting record is a normal change.
- A device adds the starting records again each time it rebuilds its data from the log.
- The list of starting records is frozen once it ships.

## Rejected alternatives

- **Each device creates its own copies.** Sync would show the copies as duplicates with "(2)".
- **Write them to the log.** Each new device would write them again with a newer clock, which would overwrite edits the Owner already made on another device.

## Consequences

- A shipped starting value can't change in a new version, or devices on different versions would show different data.

## History

- 2026-12-15: The original version.
- 2026-12-23: A starting record is retired by changing its starting value to deleted, never by removing it from the list. The log may hold changes for its id, and without the record those changes would have nothing to apply to. From [New Exercise name-clash text, and retire Weighted Crunch](https://github.com/dkelsen/fitness-app/issues/141).
