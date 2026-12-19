# Recovering sync after a restore

The server sends two values with every sync answer: a restore number and a change log ID. A Device uses them to find out that the server's change log is not the one it synced with. After a backup restore, the Device sends all its changes again and deletes nothing. After the log starts again empty, production stops syncing, and staging starts fresh. [docs/restore.md](../restore.md) and [docs/deploy.md](../deploy.md) tell the operator what to do and what the Devices do.

## The problem

A Device asks for all changes after the last `seq` it saw. A `seq` is the position of a change in the server's change log. This works only while the log keeps every change for ever. Two events break that:

- **A backup restore.** The backup is older than the data on the Devices. The server loses the changes sent after the backup, and gives new changes `seq`s that a Device already saw. The Device would skip them.
- **An empty log.** The database is made again empty, for example after a staging reset. All the `seq`s a Device saw belong to another log.

## The decision

**Restore number.** It goes up by one with each restore; `scripts/restore.sh` raises it. A Device that sees a new restore number puts its whole log back in the outbox, pulls from the start, and deletes nothing. The server skips the changes it already has. So the changes made after the backup come back from the Devices that still have them.

**Change log ID.** It is a random ID, made once with the log. Deploys, restarts and restores keep it. A new ID means a new, empty log. The server then stores none of the request's changes, because they were meant for the old log, and the Device decides what to do:

- **Production** stops syncing with an error and deletes nothing. An empty production log is never expected, so the Owner must find out why. Usually the fix is to restore the backup.
- **Staging** (`SYNC_FRESH_START`) starts fresh. The Device deletes what it synced with the old log, keeps its outbox, and pulls from the start. Staging data can be lost, and a reset is a normal step there.

The Device checks the change log ID before the restore number, because a new log also starts the restore number again.

## Alternatives we did not choose

- **Wipe the Devices and load them again from the server.** This loses every change made after the backup. The Devices are the only place that still has them.
- **Rebuild the server from one Device.** One Device may not have the changes of the others, and the server would have to trust one Device's copy over the backup.
- **Pull by clock instead of by `seq`.** Clocks come from the Devices and are not in the order the server stored the changes. A Device that was offline sends old clocks late, so a pull by "clocks after the last one seen" would miss them. A `seq` is in the order of storage.
- **Start fresh on production too.** This deletes synced data on every Device when the log is empty by mistake. Stopping costs a short break in sync and loses nothing.
