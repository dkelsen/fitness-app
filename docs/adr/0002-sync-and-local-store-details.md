# Sync and local store details

[ADR 0001](0001-local-first-sync.md) decides that each Device keeps its own copy of the data and syncs through a change log on the server. This ADR records how the Sync Engine builds that: the clock, the merge, the sync protocol, the Device database and the server tables. These decisions were code comments before. Each section names the code it applies to, so you can find it.

## Clocks are fixed-width text, so text order is time order

Each change has a hybrid logical clock (HLC): a timestamp made of the wall time in ms, a counter, and the device id. We write it as a fixed-width string, `<wall ms, 15 digits>:<counter, 4 hex digits>:<device id>`. So when you compare two clocks as strings, you get their order. Two changes made in the same ms on one Device differ by the counter. On two Devices, the device id breaks the tie.

The Device and the server check a clock against the same pattern, so both sides agree what a well-formed clock is.

Where: `src/lib/sync/clock.ts`, `CLOCK_PATTERN` and `formatClock`; the server check in `src/lib/server/sync/shape.ts`, `checkChange`; the `clock` column in `src/lib/server/db/change-log.ts`.

## A new clock is always later than any clock the Device has seen

The clock of a new change is later than `seen`, the largest clock the Device has seen or made (undefined on a new Device). So a Device whose own wall clock is behind still makes changes that win over the changes it saw. When the counter is full (`0xffff`), the new clock moves one ms ahead with counter 0. This keeps the order.

Where: `src/lib/sync/clock.ts`, `nextClock`.

## A Device does not trust clocks from the server

The server checks the shape of every clock it gets. A Device must not trust that. A clock that is not well formed must never win a field, and must never stop the Device's own changes from being well formed. Also, a change's clock must name the change's own Device.

- When the Device merges, it skips a change whose clock is not well formed. Such a clock could win every field, or stop the Device's clock from moving on. The change stays in `changes` only. (Changes of a record type or field that this Device does not register also stay in `changes` only.)
- When a sync answer has a change whose clock is not well formed, or names another Device than the change, the round takes nothing of the answer. Sync stops with an error (`BadPulledChange`, which shows as the sync state `error`).

Where: `src/lib/sync/clock.ts`, `isClockOf`; `src/lib/sync/database.ts`, `DeviceDb.applyChanges`; `src/lib/sync/sync.ts`, `BadPulledChange` and `syncOnce`. Tested in `src/lib/sync/server-clocks.test.ts`.

## Ids are UUIDv7, in lower case

An id is a UUIDv7: 48 bits of Unix time in ms, then random bits. Ids made later sort later. This keeps the change log and the record tables roughly in creation order.

The server accepts UUIDs in lower case only, as Devices make them. A change comes back exactly as it was sent, so the Device finds it by its change id.

Where: `src/lib/sync/uuid.ts`, `newId` and `UUID_TEXT`; `src/lib/server/sync/shape.ts`, `isUuid`.

## A change sets one field, and a resend is safe

- The Device makes the change id (a UUIDv7). The server stores each change once. A change the server already has is skipped, so a Device can send a change again with no harm.
- The value of a change is any JSON.
- A delete is the change `deleted = true`. Every record type has the field `deleted`.

Where: `src/lib/sync/protocol.ts`, `Change`; `src/lib/sync/database.ts`, `DELETED`; `src/lib/server/db/change-log.ts`, `changeLog.changeId` (unique); `src/lib/server/sync/sync.ts`, the insert with `onConflictDoNothing` in `createSyncHandler`.

## Merge: per field, the larger clock wins

Merge is the rule that turns a log of changes into records. Per field, the change with the larger clock wins. The order in which changes arrive does not matter, and a change applied twice changes nothing. So every Device that has the same changes shows the same records. The merge code is pure: no Dexie and no I/O.

Two more rules in the merge code:

- It copies an object only once per call, and changes in place only the objects that this call made (copy-on-write). The caller's state is never changed.
- Record types, record ids and field names come from the log, so `__proto__` can be a name too. The code reads and sets only own properties, also when the key is `__proto__`.

Where: `src/lib/sync/merge.ts`, `merge` (the `made` WeakSet), `own` and `put`.

## Request size limits fit the server's body limit

- A Device sends at most `MAX_CHANGES_PER_REQUEST` (500) changes in one request. The server refuses more.
- A Device puts at most `MAX_REQUEST_BYTES` (400 KB) of JSON in one request body. The server (SvelteKit adapter-node) refuses bodies over 512 KB by default (`BODY_SIZE_LIMIT`), so this leaves room.
- One value is at most 64 KB (`MAX_VALUE_BYTES`). So a request with one change always fits.
- A batch always takes the first waiting change, even when the size check would stop it, so a sync never gets stuck.
- The server sends at most `MAX_CHANGES_OUT` (1000) changes in one answer. It reads one row more than that. If that row is there, the answer says `more`, and the Device pulls again.

Where: `src/lib/sync/protocol.ts`; `src/lib/sync/sync.ts`, `batch`; `src/lib/server/sync/shape.ts`, `MAX_VALUE_BYTES`; `src/lib/server/sync/sync.ts`, `MAX_CHANGES_OUT` and `.limit(MAX_CHANGES_OUT + 1)`.

## A sync runs in rounds, and each round saves its progress

A sync runs rounds until every outbox change has gone up and the server has no more changes. Each round sends a batch of outbox changes with the last `seq` it saw, merges the changes the server returns, sets the `seq` of the sent changes that came back, and saves the new last `seq`. So a sync that stops part way, for example when the connection drops, continues from the last saved `seq`, not from the start.

A round does not send the outbox changes that an earlier round of the same sync sent.

A failed round changes nothing on the Device. It throws `SyncError` when the server refuses, and `ServerUnreachable` when the server can't be reached. The outbox waits for the next sync.

Where: `src/lib/sync/rounds.ts`, `syncRounds`; `src/lib/sync/sync.ts`, `syncOnce`.

## One sync at a time, and what a failed sync shows

Only one sync runs at a time. When a sync is asked for while one runs, one more runs after it. On a failure, it stops, even if one more was asked for: the next trigger tries again.

The sync states:

| State     | When                                                                                                                    | What happens                                                                                                                      |
| --------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `idle`    | The last sync worked, or none has run yet.                                                                              |                                                                                                                                   |
| `syncing` | A sync runs now.                                                                                                        |                                                                                                                                   |
| `sign-in` | Signed out, or the server refused the Auth Session (401: none, or expired) or the account (403: not the allowed email). | Changes wait in the outbox. Settings shows "Sign in to sync".                                                                     |
| `offline` | The server could not be reached, or failed (5xx).                                                                       | Sync waits for the next trigger, quietly. This is not an error the Owner must handle.                                             |
| `error`   | Any other failure, such as a 400 or an answer that sync can't read.                                                     | Changes wait in the outbox, triggers keep trying, and the next sync that works clears it. Settings says so: no failure is silent. |

Where: `src/lib/sync/auto-sync.ts`, `SyncState`, `stateAfter`, `syncUntilNoneAsked` and `requestSync`.

## Sync again after the Auth Session check

On launch, the app asks the server who is signed in, then syncs if signed in. Right after sign-in, the launch sync runs before the app knows that it is signed in. This second sync sends the changes that waited.

Where: `src/lib/device-store.ts`, `refreshAuthSessionAndSync`.

## Restore number and change log ID

The server sends two values about its change log with every sync answer. They are stored in the one row of `sync_meta`. [docs/restore.md](../restore.md) and [docs/deploy.md](../deploy.md) tell the operator what the Devices do. This section records how the code does it.

**Restore number.** It goes up by one with each backup restore. `scripts/restore.sh` raises it. After a restore, the server may have lost changes, and it gives new changes `seq`s that a Device already saw. So a Device that sees a new restore number:

1. puts its whole log back in the outbox, to send again (the server skips the changes it has),
2. starts the next pull from the start,
3. deletes nothing, and
4. does not merge this answer, because its `seq`s belong to the old count.

A database that never synced may have no `sync_meta` row yet. Then the restore script makes the row with restore number 1.

**Change log ID.** It is the identity of the server's change log: a random UUID, made once with the `sync_meta` row. Deploys, restarts and a backup restore keep it. It changes only when the log starts again empty, as after a staging reset. Then the `seq`s the Device saw belong to another log.

- The Device sends the change log ID it synced with last. When the server's log has another ID, the server stores none of the request's changes: they were meant for the old log. The answer has the new ID, and the Device decides.
- If the server allows a fresh start (`SYNC_FRESH_START`, staging only), the Device deletes its synced changes and the records built from them, keeps its outbox to send to the new log, and pulls from the start. It does not merge this answer, because its `seq`s may already be in the new log.
- The fresh start is off by default. Production never allows it. There the Device stops syncing with `ChangeLogChanged` and deletes nothing: the Owner must find out why the log changed.

The Device checks the change log ID before the restore number, because a fresh start also starts the restore number again.

After a restore or a fresh start, the next rounds pull from the start, and they must not skip what earlier rounds of the same sync sent. After a restore the whole log is in the outbox again, and after a fresh start the outbox is all that is left. The server may not have what earlier rounds sent, so they send it again.

Where:

- `src/lib/sync/protocol.ts`, `SyncRequest.changeLogId`, `SyncResponse.restoreNumber`, `changeLogId` and `freshStart`.
- `src/lib/sync/sync.ts`, `syncOnce`, `sendAllAgain`, `startFresh`, `ChangeLogChanged` and `Round.pullFromStart`.
- `src/lib/sync/rounds.ts`, `syncRounds` (clears `sent`).
- `src/lib/server/db/sync-meta.ts`, `restoreNumber` and `changeLogId`.
- `src/lib/server/sync/sync.ts`, `SyncOptions.freshStart` and `forThisLog` in `createSyncHandler`.
- `scripts/restore.sh`, `RESTORE_NUMBER_SQL`.

## The server's change log table

The change log is the only data the server keeps besides sign-in. Each row sets one field of one record. Rows are appended once and never changed or removed. The server knows nothing about record types or fields: it stores what a Device sends and gives it back in `seq` order.

- `seq` is the order of arrival. Devices pull the changes after the last `seq` they saw.
- `change_id` is unique, so a change the log already has is skipped.
- `clock` is the HLC as a fixed-width string.

Appends take a Postgres advisory lock (`APPEND_LOCK`, any constant: it only names the lock), so one append runs at a time and rows commit in `seq` order. Without it, a Device could read `seq` 6 while `seq` 5 is not committed yet, and never see `seq` 5.

Where: `src/lib/server/db/change-log.ts`, `changeLog`; `src/lib/server/sync/sync.ts`, `APPEND_LOCK` and the transaction in `createSyncHandler`.

## The sync meta row

`sync_meta` holds values about the change log as a whole, sent with every sync answer. It has one row only: the `id` column can only be true. To add a value, add a column with a default, so the one row gets it (additive only).

A database with no row yet gets it on the first sync request, with the defaults: restore number 0 and a new change log ID. Two requests that make it at the same time both get the same row.

Where: `src/lib/server/db/sync-meta.ts`, `syncMeta`; `src/lib/server/sync/sync.ts`, `readSyncMeta`.

## The server checks only the shape of a request

The server checks the shape of what a Device sends, never the domain: any record type, any field and any JSON value is accepted. One bad change makes the whole request bad: the server refuses the whole batch (400) and stores nothing. The checked request keeps only the keys that the protocol has.

The server also refuses values that Postgres can't store. Postgres refuses the NUL character in `text` and `jsonb`. A lone surrogate (half of a UTF-16 pair) is not valid Unicode: `jsonb` refuses it, and `text` changes it. The check walks every key and every value at every depth (through the `JSON.stringify` replacer). A value nested too deep to walk is refused.

Where: `src/lib/server/sync/shape.ts`, `checkSyncRequest`, `checkChange`, `isStorableValue` and `isStorable`; `src/lib/server/sync/sync.ts`, `createSyncHandler`.

## The server database

- The schema holds Better Auth's tables, the change log and its one row of sync meta. Per ADR 0001, the server never gets a domain schema. Drizzle Kit reads `schema.ts` to make migrations. Change the schema additively only (see [drizzle/README.md](../../drizzle/README.md)).
- Better Auth's tables are as its CLI generated them (auth 1.7.30) for Drizzle and Postgres. Make them again only when Better Auth is upgraded, and keep the change additive. To make them again:
  1. Write a throwaway config file that exports `auth = createAuth({...})` from `src/lib/server/auth/auth.ts`. Dummy values are fine.
  2. Run `pnpm dlx auth@<version> generate --config <file> --output <file>`.
  3. Copy the tables into `auth-schema.ts`.
  4. Run `pnpm db:generate`.
- The database is opened on first use, and sign-in and sync share it, so the server keeps one connection pool. Sign-in is also made on the first request under `/api/auth`, so the build and the health check need no auth settings.
- Production uses postgres.js and tests use PGlite. Both fit the one type `Db`.
- The container's entry point applies the migrations, then starts the server. If a migration fails, the process exits with an error, the new container never becomes healthy, and Dokploy keeps the old one. The entry point is plain JavaScript, because it runs as it is in the runtime image, next to `build/`.

Where: `src/lib/server/db/schema.ts`; `src/lib/server/db/auth-schema.ts`; `src/lib/server/db/app-db.ts`, `getDb`; `src/lib/server/auth/index.ts`, `getAuth`; `src/lib/server/db/index.ts`, `Db`; `scripts/start.js`.

## The Device database

The Device keeps an IndexedDB database, through Dexie. Its tables:

- `changes`: the Device's full copy of the change log. A change with no `seq` yet is in the outbox: the server may not have it. Such a change has `outbox = 1`, and the field is removed when the change gets its `seq`. `outbox` is indexed, to find the outbox fast.
- One table per registered record type: the current value and clock of each field, so a new change merges without a replay. Deleted records stay, with `deleted = true`.
- `meta`: one row per setting (see `Meta`).

The record tables can always be built again from `changes` and the starting records. The Device builds them again when they were built by another app version or schema version. An update may know record types and fields that the old app left out, and a fix to the merge repairs the tables this way. A new Device builds them when it first opens. A rebuild makes the given changes the whole log, and deletes every other change and record.

To find the outbox, a sync reads the whole outbox through the index, then filters it in memory. A Dexie filter walks a cursor one change at a time, which is many times slower.

The app opens its database on launch. An end-to-end test that opens the database itself first waits for the app's database to exist, so the test never makes an empty one (`e2e/sync-status.e2e.ts`, `addWaitingChange`).

Where: `src/lib/sync/database.ts`, `DeviceDb`, `StoredChange.outbox`, `rebuildIfStale` and `rebuildFrom`; `src/lib/sync/sync.ts`, `syncOnce`.

## When to raise the schema version

The two comments on the schema version disagreed. `database.ts` said to raise it when a record type is added. `store.ts` said to raise it when a record type or a field is added. This is what the code does:

- Each record type has its own Dexie table, `record_<name>`. A new table needs a new Dexie version. So **you must raise the schema version when you add a record type.**
- The record tables index only `id`, so a new field does not change the Dexie schema. `rebuildIfStale` builds the record tables again when the app version or the schema version changed. A Docker image gets a new app version on each commit (the git commit, in `Dockerfile`), so a deployed app rebuilds and picks up a new field without a raise. A dev build (`APP_VERSION` falls back to `dev`) and the tests have a fixed app version. There, only a raise of the schema version forces the rebuild. So a raise for a new field is not needed in production, but it is safe and makes the rebuild happen everywhere.

The schema version defaults to 1. The app's value is `schemaVersion` in `src/lib/device-records.ts`. Later slices add their record types there, and raise it.

Where: `src/lib/sync/database.ts`, `DatabaseOptions.schemaVersion` and `rebuildIfStale`; `src/lib/sync/store.ts`, `StoreOptions.schemaVersion`; `src/lib/device-records.ts`, `schemaVersion`.

## Record types of old app versions stay in the log

The record types are listed apart from `device-store.ts`, which needs the browser. So tests can open a store with the same record types and schema version as the app.

Changes of a record type that an older app version had stay in the log, and the store leaves them out. For example, the notes of the old Sync check page went away in #53. Staging Devices hold note changes in their log, and the server's log has them too. Such a Device still opens with the newer app version, and syncs, with notes kept as a record type it does not know. The test opens a store as the app before #53 (the Sync check note and Exercises, schema version 3), then as this app.

Where: `src/lib/device-records.ts`, `recordTypes`; `src/lib/device-records.test.ts`, `oldApp`.

## Starting records in the Device database

ADR 0001, "Starting records", decides what starting records are. In the code, each field of a starting record gets `STARTING_CLOCK`, which is lower than the clock of any real change (wall time 0, counter 0, and the nil device id). A rebuild adds the starting records straight into the record tables, not through `applyChanges`: starting values are not changes, and they don't move the Device's clock.

Where: `src/lib/sync/database.ts`, `RecordType.starting`, `StartingRecord`, `STARTING_CLOCK`, `startingRow` and `rebuildFrom`.

## The store is the one API that pages use

- Pages write and read data only through the Device store. Every write goes, in one transaction, to the change log (as outbox changes) and to the record tables. Reads come from the record tables. `sync()` exchanges changes with the server.
- A write makes one change per field. Besides the record type's fields, it takes `deleted: false`, which undeletes the record. The log keeps the delete and the undelete. Use `remove` to delete.
- Reads return records in id order. A list loads after the page shows, because it comes from the Device store. `live` starts as `undefined` until the first read.
- `src/lib/device-store.ts` holds the app's one Device store. It opens on launch, and sync runs by itself. The logic is in `src/lib/sync/`, where it is tested. This file only wires it to the browser. Pages use the Exercise module (`deviceExercises`) for Exercises, never the store.

Where: `src/lib/sync/store.ts`, `openStore`, `Store.write`, `Store.read` and `Store.live`; `src/lib/device-store.ts`, `deviceStore` and `deviceExercises`.

## Safety rules change only what is shown

A safety rule (ADR 0001) gets the records of one type and returns what pages see. Its result is never stored or written to the log.

- It gets the deleted records too (`deleted: true`), so it can keep one, for example as Archived when something refers to it. A record that it returns with `deleted: true` is not shown.
- `clockOf(id, field)` gives the clock of the change that set that field of record `id`, the lowest clock for a starting value, or undefined when no change set it. So a rule can tell which of two values was set later. Pages never see clocks.

Where: `src/lib/sync/store.ts`, `SafetyRule`, `ClockOf` and `Store.read`.

## The safety rules of Exercises

ADR 0001 decides the two rules. These are the details:

- **Deleted but used.** A deleted Exercise that something refers to shows as Archived, so nothing points at a missing Exercise. This happens when one Device deletes an Exercise that another Device started to use offline. Restore brings it back. The other deleted Exercises stay hidden.
- **"(2)".** Among the shown Exercises (Archived ones and the deleted ones kept as Archived count too), the one whose name was set later shows as "Name (2)", the next as "Name (3)". The order uses the clock of the `name` field. Clocks are unique, so the order is the same on every Device. Names match when they are the same, ignoring case and extra spaces. `storedName` keeps the name as it is stored.
- A "(2)" name is only shown, never saved. But the shown name is taken: a new or edited Exercise can't use it, and search offers no "Add" for it. `sameName` checks the shown Exercises: Archived ones count, and hidden deleted ones don't. When you edit an Exercise, its own stored name is free for it, but a "(2)" name that it shows is still taken.
- Two Exercises with the same name keep id order in the list, because the store reads in id order and the sort is stable.

The end-to-end tests in `e2e/same-name.e2e.ts` add the same name on two Devices (two browser contexts), one of them offline. All tests share one database, and the other browser runs at the same time, so each test uses names that only it writes.

Where: `src/lib/exercises/exercises.ts`, `exerciseSafetyRule`, `numberSameNames`, `shownAs`, `sameName` and `exercisesOf`.

## Exercise edits write only what changed

- An edit writes only the fields that changed. So an edit of other fields on another Device stays.
- The secondary Muscles are an unordered set, stored as one field: a later change replaces the whole set (ADR 0001 decides this exception).
- Restore writes `archived = false` and `deleted = false`, so it also undoes a delete. It refuses a shown Exercise that is not Archived.
- `primaryMuscle` is undefined only while a synced record has not got all its fields yet.

Where: `src/lib/exercises/exercises.ts`, `edit`, `restore`, `Exercise.primaryMuscle` and `Exercise.secondaryMuscles`.

## Lists use fractional sort keys

ADR 0001 decides that a list is child records with a sort key. A sort key is a fractional index: a string of base-62 digits, read as a fraction after the point. String order is key order. To add or move an item, write a key between the keys of its new neighbours. Only that item changes, so two Devices can add and move items offline and both changes stay.

A key never ends with the digit 0, so there is always room before it. Two Devices can make the same key for different items, so sort by key, then by record id.

Where: `src/lib/sync/sort-key.ts`, `keyBetween`.

## Ask for persistent storage on first launch only

The app asks the browser to keep the data (persistent storage, issue #34), so the browser doesn't clear it when space runs low. The app asks on first launch only, because some browsers ask the Owner each time. If the browser refused, it is still refused on the next launch, when the app does not ask again. Settings then shows the storage row.

Where: `src/lib/sync/keep-data.ts`, `keepData`; `src/lib/device-store.ts`, `keepDeviceData`. Tested in `e2e/sync-status.e2e.ts`.
