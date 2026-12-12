# Restore a backup

You need the backup key file, `rclone`, `age`, and SSH access to the server as a user that can run `docker`.

1. In the Dokploy project `fitally`, create a PostgreSQL 18 database `fitally-db-restore`, with database and user `fitally` and a random password. Deploy it.
2. Run:

   ```sh
   scripts/restore.sh --ssh <ssh host of the server> --key <path to fitally-backup.key>
   ```

   It asks for `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY`. Copy them from the environment of `fitally-backup` in Dokploy. It loads the newest backup (`--help` shows how to pick another) and lists the restored tables.

3. Switch to the restored database: copy the "Internal Connection URL" of `fitally-db-restore`, set it as `DATABASE_URL` in `fitally` and `fitally-backup`, and deploy both.
