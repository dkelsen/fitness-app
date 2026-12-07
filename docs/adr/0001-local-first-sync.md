# Local-first, with our own sync

Each device, such as a phone or a laptop, keeps a full copy of your data and works fully without internet. You can start a Lifting Session in a gym with no signal, and you can edit anything offline. When a device is online, it sends its changes to the server and gets the changes from your other devices. The server keeps the main copy, and the backups are made from that copy.

Because all pages read data from the device, SvelteKit renders nothing on the server. The server only stores data and handles sign-in. You must sign in to sync, but not to use the data on your device.

## When two devices change the same thing

If two devices change the same detail, for example the name of a Workout Day, the later change wins. Changes to different details are all kept.

The server accepts every change. It steps in only when a change would break the data:

- If you delete an Exercise or a Program that another device used offline, the server archives it instead.
- If two devices create an Exercise with the same name, the server keeps both and adds "(2)" to the second name.
- If two devices start the same Workout Day, the server keeps both Workout Sessions, and the later one counts as a redo.

The app enforces domain rules on the device, when you make the change. For example, you must end a Cycle before you add or remove Workout Days of its Program. The server does not check these rules again. So if your offline phone starts a Cycle and your laptop removes a Workout Day before the phone syncs, the server keeps both changes.

## Why

Only one person uses the app, so a conflict needs that person on two devices with changes that did not sync yet. This is rare. We chose the simplest rules that never lose data.

We did not use a ready-made sync product. In December 2026, each one we checked either needed extra services to run, replaced our database with its own, or left the conflict rules to us anyway.
