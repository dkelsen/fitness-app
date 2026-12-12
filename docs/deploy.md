# Deploy FitAlly

Do this once to put FitAlly on a Dokploy server. You prepare some accounts and keys, then `scripts/setup.sh` makes everything else: the R2 backup bucket, the backup key, the Dokploy database, app and backup service, and the GitHub Actions secrets for the deploy job.

## 1. Collect these values

Put them in your password manager. The script asks for them in step 3.

| Value                           | Where to get it                                                                                                                                                                                                                    |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **FitAlly domain**              | For example `fitally.example.com`. Point its DNS A record to the server first.                                                                                                                                                     |
| **Dokploy URL**                 | The HTTPS address of the Dokploy dashboard, for example `https://dokploy.example.com`.                                                                                                                                             |
| **Dokploy API key**             | Dokploy: "Settings", "Profile", "API/CLI Keys", "Generate New Key". Keep it: the deploy job uses it.                                                                                                                               |
| **Cloudflare account ID**       | Cloudflare, R2 overview page. Turn on R2 first (it asks for a payment method, even on the free tier).                                                                                                                              |
| **Cloudflare API token**        | Cloudflare: "Manage account", "Account API tokens", "Create token", custom token. Add two permissions, both under "Account": "Workers R2 Storage" with "Edit", and "Account API Tokens" with "Edit". You can delete it afterwards. |
| **Allowed email**               | The one Google account that can sign in.                                                                                                                                                                                           |
| **Google client ID and secret** | Step 2.                                                                                                                                                                                                                            |

Also:

- In Dokploy, "Settings", "Git": add one GitHub provider and install it on `dkelsen/fitness-app`.
- Install `jq`, `age` and `gh` (`brew install jq age gh`), and run `gh auth login` with an account that is admin of the repository.

## 2. Create the Google OAuth client

1. At https://console.cloud.google.com, create a project `FitAlly`.
2. "Google Auth Platform", "Get started": app name `FitAlly`, your email, audience "External". Then "Audience", "Publish app".
3. "Clients", "Create client", "Web application", with:
   - JavaScript origin: `https://<your domain>`
   - Redirect URI: `https://<your domain>/api/auth/callback/google`
4. Save the client ID and secret. Google shows the secret only once.

## 3. Run the setup script

From the root of the repository:

```sh
scripts/setup.sh
```

It asks for each value from step 1 in the terminal: paste it and press Enter. Keys and secrets are hidden as you type. You do not paste them anywhere else: the script stores the Google values and the email in the Dokploy app, and the Dokploy URL and API key as GitHub Actions secrets.

It ends with `Done.` If it stops with an error, fix the cause and run it again. It skips what it already made.

## 4. Keep the backup key safe

The script wrote the private backup key to `~/fitally-backup.key`. It is the only way to read the backups. Put the file in your password manager, keep one offline copy, then delete it from your computer.

## 5. Check that it works

1. In Dokploy, wait until the first deploy of `fitally` is done. Open `https://<your domain>` and sign in.
2. In Dokploy, open `fitally-backup`, "Schedules", and run `nightly backup` once. Its last log line must be `uploaded postgres/fitally-<date and time>.dump.age`.
3. On GitHub, "Actions": re-run the newest CI run on `main`. The "Deploy to Dokploy" job must pass. (Runs from before the setup failed there, because the secrets were missing.)

From now on, each push to `main` that passes CI deploys the app. To install it on Android, open it in Chrome or Firefox and choose "Add to home screen".

To restore a backup, see [restore.md](restore.md).
