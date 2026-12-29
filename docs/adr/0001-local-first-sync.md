# Local-first, with our own sync

Status: Accepted, 2026-12-07.

## Context

One person, the Owner, uses the app, often in a gym with no signal, on devices such as a phone and a laptop. A conflict needs changes to the same thing on two devices before either syncs. This is rare, so we want the simplest rules that never lose data.

## Decision

- Each device keeps a full copy of the data and works offline. Sign-in is needed only to sync.
- Pages read data from the device, so SvelteKit renders nothing on the server.
- The server handles sign-in and keeps a log of changes, which the backups copy. The log is add-only: the server adds each change once and never changes or removes it. Each change sets one field of one record. A delete is a change that marks the record as deleted. The server does not know what an Exercise or a Set is, does not merge changes and does not keep the current data.
- A device asks for the changes after the last one it saw and builds the current data from the log.
- If two devices change the same field, the later change wins. Changes to different fields are all kept.
- Conflict rules step in only when a change would break the data:
  - A deleted record that is still used, such as an Exercise in a Workout Session, shows as Archived. Otherwise it is hidden.
  - If two devices create an Exercise with the same name, the later one shows "(2)" after its name.
  - If two devices start the same Workout Day, both Workout Sessions are kept, and the later one is a redo (see the addition of 2026-12-29 below).
- These rules change only what the app shows and are never saved. All devices apply them to the same log, so all show the same result.

_Added on 2026-12-29, from [Two Devices change the same Lifting Session](https://github.com/dkelsen/fitness-app/issues/217):_

If the later of two Lifting Sessions ("Workout Sessions" above) of one Cycle Day started before the first was finished, the app shows both as one. In each box, the Set saved last shows. Both are still kept as they were saved, and a later one that started after the finish is still a redo. We do this because the Owner trained once, on two Devices, and as a redo the later one would hide the Sets of the first.

Known limit: the app can take a real redo for the same training. Example: the laptop finishes at 10:30 and starts a redo at 10:40, and the offline phone finishes the first Lifting Session at 10:50. The redo then also shows the Sets of the first one. No data is lost. A field that says what a Lifting Session redoes would remove this limit.

## Rejected alternatives

- **A ready-made sync product.** In December 2026, each one we checked needed extra services, replaced our database with its own, or left the conflict rules to us anyway.
- **Server tables for each record type.** The server never reads the data. With tables, each record type would be defined twice, and each new feature would need server changes.
- **Saving the results of conflict rules as changes.** A saved "Bench Press (2)" goes out of date: it keeps its "(2)" after you rename the first one. A shown result is always current. Also, a rule with a bug would leave wrong data in the log.

## Consequences

- A change to the shape of the data may only add. See [Changing the shape of synced data](../../CODING_STANDARDS.md#changing-the-shape-of-synced-data).
- A list, such as the Prescriptions of a Workout Day, is records with a parent id and a sort key, not one field, so two devices can add and move items at once.
- Domain rules are checked on the device when you make a change, not again during sync. So two offline changes that together break a rule are both kept.
- The log grows without end. If that becomes a problem, the server can also build the current data, as an extra copy it can always rebuild.
- A bug in a rule or in the sync code is fixed by fixing the code and replaying the log. The log is never edited.

## History

- 2026-12-07: First version.
- 2026-12-15: Secondary Muscles of an Exercise are one field, an exception to the list rule ([#51](https://github.com/dkelsen/fitness-app/issues/51)).
- 2026-12-15: Starting records: records that come with the app and are never written to the log ([#51](https://github.com/dkelsen/fitness-app/issues/51)).
- 2026-12-16: Reworded how deleted records that are still used are shown; same meaning ([#51](https://github.com/dkelsen/fitness-app/issues/51)).
- 2026-12-19: Rewritten shorter as one decision in Nygard's format; the decision is unchanged. Starting records moved to [ADR 0002](0002-starting-records.md), and the data-shape rules to [CODING_STANDARDS.md](../../CODING_STANDARDS.md#changing-the-shape-of-synced-data). The secondary Muscles exception and the examples were dropped; tests state them. The old text is in commit 8f24702 ([#85](https://github.com/dkelsen/fitness-app/pull/85)).
- 2026-12-29: Two Lifting Sessions of one Cycle Day that ran at the same time show as one, with a known limit ([#217](https://github.com/dkelsen/fitness-app/issues/217)).
