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

A delete is a change like any other: it marks the record as deleted. Nothing is removed from the log. A deleted record that something still uses shows as Archived. A deleted record that nothing uses is hidden.

The app enforces domain rules on the device, when you make the change. For example, you must end a Cycle before you add or remove Workout Days of its Program. These rules are not checked again during sync. So if your offline phone starts a Cycle and your laptop removes a Workout Day before the phone syncs, both changes are kept.

## Why

Only one person uses the app, so a conflict needs that person on two devices with changes that did not sync yet. This is rare. We chose the simplest rules that never lose data.

We did not use a ready-made sync product. In December 2026, each one we checked either needed extra services to run, replaced our database with its own, or left the conflict rules to us anyway.

The server keeps only a log because it never reads your data: every screen gets its data from the device. So the server does not need to understand the data. If the server had its own tables for Exercises, Sets and the rest, every kind of record would be defined twice, and every new feature would need changes on the server too. The log also lets us repair the data if our sync code has a bug: fix the code and replay the log.
