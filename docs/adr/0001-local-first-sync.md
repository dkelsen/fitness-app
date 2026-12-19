# Local-first, with our own sync

Each device, such as a phone or a laptop, keeps a full copy of your data and works fully without internet. You can start a Lifting Session in a gym with no signal, and you can edit anything offline. When a device is online, it sends its changes to the server and gets the changes from your other devices. The server keeps every change, and the backups are made from the server.

Because all pages read data from the device, SvelteKit renders nothing on the server. The server only stores changes and handles sign-in. You must sign in to sync, but not to use the data on your device.

## The server keeps a log of changes

The server stores one thing: a log of changes. Each change sets one field of one record, for example the reps of a Set. The server adds each change to the end of the log, once, and never changes or removes it. A device asks for all changes after the last one it saw.

The server does not know what an Exercise or a Set is. It does not merge changes and does not keep the current data. Each device builds the current data from the log. The log can grow large. If that becomes a problem, the server can build the current data from the log, as an extra that can always be built again.

## When two devices change the same thing

If two devices change the same detail, for example the name of a Workout Day, the later change wins. Changes to different details are all kept.

The server accepts every change. Each device applies the same rules to the same log, so every device shows the same result. The rules step in only when a change would break the data:

- If you delete an Exercise or a Program that another device used offline, it becomes Archived instead.
- If two devices create an Exercise with the same name, both are kept, and the later one gets "(2)" after its name.
- If two devices start the same Workout Day, both Workout Sessions are kept, and the later one counts as a redo.

_Reworded on 2026-12-16, from [Build Slice 2: Exercise library](https://github.com/dkelsen/fitness-app/issues/51), for clarity; the meaning is unchanged:_

A delete is a change like any other: it marks the record as deleted. Nothing is removed from the log. A deleted record that is still used by another record, such as a Workout Session, shows as Archived. A deleted record that is not used anywhere is hidden.

These rules change only what the app shows, not the data. For example, the second "Bench Press" shows as "Bench Press (2)", but its saved name stays "Bench Press". The app checks the rules again each time it shows the data.

Why not save "Bench Press (2)" as a change? A saved result goes out of date. If you later rename the first "Bench Press", the second one would still be called "Bench Press (2)", although it is no longer a duplicate. A result that is only shown is always current: the second one then shows as "Bench Press" again. Also, a rule with a bug that saved changes would leave wrong data in the log. A rule that only shows its result is fixed by fixing the code.

The app enforces domain rules on the device, when you make the change. For example, you must end a Cycle before you add or remove Workout Days of its Program. These rules are not checked again during sync. So if your offline phone starts a Cycle and your laptop removes a Workout Day before the phone syncs, both changes are kept.

## Changing the shape of data

The log keeps every change forever. Also, a device can run an older version of the app for a while: a PWA updates on the next launch, and a phone offline in the gym keeps its old version until it has signal again. So a change to the shape of the data must work for old apps and for old entries in the log:

1. **Only add.** A new field or a new kind of record is always safe. An old app keeps changes it does not understand in its log and ignores them. When the app updates, it replays its log and uses them.
2. **Never rename a field, and never give a field a new meaning.** To change a field, add a new field and stop writing the old one.
3. **Keep reading old fields.** Old values stay in the log, and a new device replays them. The app can stop writing a field, but it must still read it, or turn it into the new field when it reads the log. Never edit the log itself.

A list, such as the Prescriptions of a Workout Day, is not one field. Each item is its own record, with the id of its parent and a sort key. Then two devices can add and move items at the same time, and both changes are kept.

_Added on 2026-12-15, from [Build Slice 2: Exercise library](https://github.com/dkelsen/fitness-app/issues/51):_

One exception: the secondary Muscles of an Exercise are one field. A later change replaces the whole set, with no merging, which keeps the logic simple. The cost is small: the set is picked as one choice, so two devices rarely change it offline at the same time, and a lost edit is easy to see and fix.

_Added on 2026-12-15, from [Build Slice 2: Exercise library](https://github.com/dkelsen/fitness-app/issues/51):_

## Starting records

Some records come with the app, such as the starter Exercises. They have fixed ids, the same on every device, and they are never written to the log. A device treats each field of a starting record as if a change with the lowest possible clock had set it. So any real change wins over a starting value, and an edit, archive or delete of a starting record is a normal change. A device adds the starting records again each time it rebuilds its data from the log.

Starting records have fixed ids. Otherwise each device would create its own copy of every starter Exercise, and sync would show the copies as duplicates with "(2)". They stay out of the log because each new device would write them again with a newer clock, which would overwrite edits the Owner already made on another device.

The list of starting records is frozen once it ships. If a starting value changed in a new version, devices on different versions would show different data.

_Added on 2026-12-19, from [refactor: ban code comments, with a ratchet](https://github.com/dkelsen/fitness-app/pull/85):_

## Clocks, ids and sort keys

These formats are in the log for ever, so they cannot change:

- "Later" means a later hybrid logical clock (HLC): wall time in ms, a counter and the device id. It is fixed-width text, `<wall ms, 15 digits>:<counter, 4 hex digits>:<device id>`, so the text order of two clocks is their time order.
- Ids are UUIDv7 in lower case. Ids made later sort later, and the server accepts lower case only.
- The sort key of a list item is a fractional index: base-62 digits read as a fraction, compared as text. To add or move an item, write a key between its new neighbours. Two items can get the same key, so sort by key, then by id.

## Why

Only one person uses the app, so a conflict needs that person on two devices with changes that did not sync yet. This is rare. We chose the simplest rules that never lose data.

We did not use a ready-made sync product. In December 2026, each one we checked either needed extra services to run, replaced our database with its own, or left the conflict rules to us anyway.

The server keeps only a log because it never reads your data: every screen gets its data from the device. So the server does not need to understand the data. If the server had its own tables for Exercises, Sets and the rest, every kind of record would be defined twice, and every new feature would need changes on the server too. The log also lets us repair the data if our sync code has a bug: fix the code and replay the log.

## History

- 2026-12-07: First version.
- 2026-12-15: Secondary Muscles of an Exercise are one field, an exception to the list rule ([#51](https://github.com/dkelsen/fitness-app/issues/51)).
- 2026-12-15: Starting records: records that come with the app and are never written to the log ([#51](https://github.com/dkelsen/fitness-app/issues/51)).
- 2026-12-16: Reworded how deleted records that are still used are shown; same meaning ([#51](https://github.com/dkelsen/fitness-app/issues/51)).
- 2026-12-19: Clocks, ids and sort keys: the formats of HLC clocks, UUIDv7 ids and fractional sort keys ([#85](https://github.com/dkelsen/fitness-app/pull/85)).
