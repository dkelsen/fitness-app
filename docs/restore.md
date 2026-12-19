# Restore a backup

You need the backup key file, `rclone`, `age`, and SSH access to the server as a user that can run `docker`.

1. In the Dokploy project `fitally`, create a PostgreSQL 18 database `fitally-db-restore`, with database and user `fitally` and a random password. Deploy it.
2. Run:

   ```sh
   scripts/restore.sh --ssh <ssh host of the server> --key <path to fitally-backup.key>
   ```

   It asks for `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY`. Copy them from the environment of `fitally-backup` in Dokploy. It loads the newest backup (`--help` shows how to pick another), raises the restore number (see below) and lists the restored tables.

3. Switch to the restored database: copy the "Internal Connection URL" of `fitally-db-restore`, set it as `DATABASE_URL` in `fitally` and `fitally-backup`, and deploy both.

## What the Devices do after a restore

The backup is older than the Devices' data: changes sent after the backup are not in it. The script raises the restore number in the database by one, and the server sends that number with every sync. When a Device sees a new restore number, it sends all its changes again and then gets every change from the start. So the changes made after the backup come back from the Devices that have them. Nothing is deleted from a Device.

The backup also keeps the change log ID, so the Devices know it is the same log. If a Device finds a new change log ID on production, it stops syncing and Settings shows "Sync stopped because of an error". It deletes nothing. This happens when the database was made again empty instead of restored. Restore the backup, and sync starts again. On staging, a Device starts fresh instead, because staging data can be lost.

We did not choose these:

- **Wipe the Devices and load them again from the restored server.** This loses every change made after the backup.
- **Start fresh on production too.** This deletes synced data on every Device when the log is empty by mistake. Stopping costs a short break in sync and loses nothing.

The changes come back only from Devices that still have them. A Device that was cleared or lost takes its changes that the backup doesn't have with it.

If the script stops with "could not raise the restore number", don't switch to the restored database: Devices would skip new changes. The backup is probably from before the restore number existed.
