# Deploy FitAlly

Do this once to put FitAlly on a Dokploy server. You prepare some accounts and keys, then `scripts/setup.sh` makes everything else: the R2 backup bucket, the backup key, the Dokploy database, app and backup service, a staging copy of the app, and the GitHub Actions secrets for the deploy jobs. You make one thing by hand while the script runs: a Dokploy user for staging and its API key.

Staging is a second copy of the app at `staging.<your domain>`, on the same server. In Dokploy, it is the environment `staging` of the project `fitally`, with the app `fitally-staging` and the database `fitally-staging-db`. It has its own database, so you can try a branch with real workouts and no risk to your real data. It has no backups.

## 1. Collect these values

Put them in your password manager. The script asks for them in step 3.

| Value                           | Where to get it                                                                                       |
| ------------------------------- | ----------------------------------------------------------------------------------------------------- |
| **FitAlly domain**              | For example `fitally.example.com`. See [DNS records](#dns-records) below.                             |
| **Dokploy URL**                 | The HTTPS address of the Dokploy dashboard, for example `https://dokploy.example.com`.                |
| **Dokploy API key**             | Dokploy: "Settings", "Profile", "API/CLI Keys", "Generate New Key". Keep it: the deploy job uses it.  |
| **Dokploy staging API key**     | You make it in step 3, when the script asks. See [The staging API key](#the-staging-api-key).         |
| **Cloudflare account ID**       | Cloudflare, R2 overview page. Turn on R2 first (it asks for a payment method, even on the free tier). |
| **Cloudflare API token**        | See [The Cloudflare API token](#the-cloudflare-api-token) below.                                      |
| **Allowed email**               | The one Google account that can sign in.                                                              |
| **Google client ID and secret** | Step 2.                                                                                               |

### The Cloudflare API token

1. In the Cloudflare dashboard, open "Manage account", then "Account API tokens".
2. Click "Create token", then "Start from scratch".
3. Under "Permission policies", add two permissions. For both, choose the group "Account" and the scope "Entire account":
   - "Workers R2 Storage", access "Edit".
   - "Account API Tokens", access "Edit".
4. Create the token and copy it. Cloudflare shows it only once.

You can delete the token after the setup.

### DNS records

Before you run the script, point two DNS A records to the IP address of the Dokploy server:

- `<your domain>`, for example `fitally.example.com`.
- `staging.<your domain>`, for example `staging.fitally.example.com`.

Let's Encrypt can make the HTTPS certificate of a domain only when its record points to the server.

### Also

- In Dokploy, "Settings", "Git": add one GitHub provider and install it on `dkelsen/fitness-app`.
- Install `jq`, `age` and `gh` (`brew install jq age gh`), and run `gh auth login` with an account that is admin of the repository.

## 2. Create the Google OAuth client

1. At https://console.cloud.google.com, create a project `FitAlly`.
2. "Google Auth Platform", "Get started": app name `FitAlly`, your email, audience "External". Then "Audience", "Publish app".
3. "Clients", "Create client", "Web application", with:
   - JavaScript origins: `https://<your domain>` and `https://staging.<your domain>`
   - Redirect URIs: `https://<your domain>/api/auth/callback/google` and `https://staging.<your domain>/api/auth/callback/google`
4. Save the client ID and secret. Google shows the secret only once.

Staging uses the same client, the same allowed email, and the same client ID and secret as production. The script does not ask for them again. If you made the client before staging existed, open it in "Clients" and add only the staging origin and the staging redirect URI.

## 3. Run the setup script

From the root of the repository:

```sh
scripts/setup.sh
```

It asks for each value from step 1 in the terminal: paste it and press Enter. Keys and secrets are hidden as you type. You do not paste them anywhere else: the script stores the Google values and the email in the Dokploy app, and the Dokploy URL and API key as GitHub Actions secrets.

When the script has made the staging app, it asks for the staging API key. Make the key then, as the next section says, and paste it.

It ends with `Done.` If it stops with an error, fix the cause and run it again. It skips what it already made.

### The staging API key

The staging workflows run the scripts of the branch that they deploy. Anyone who can push a branch can change those scripts. So the workflows do not get your Dokploy API key, which can do everything in Dokploy. They get the API key of a second Dokploy user, a "member" that has access only to the staging environment. Dokploy has no API to make an API key for another user, so you make this user and its key by hand:

1. In Dokploy, open "Settings", "Users", then "Add Invitation". Choose the invite method "Initial Credentials" and the role "Member". Give it an email that is not yours, for example `staging-bot@<your domain>` (Dokploy sends no email), and a long random password. Put the password in your password manager.
2. In "Users", open the menu of the new user and choose "Add Permissions". Turn on only "Create Services" and "Access to API/CLI". Under "Projects", select only the project `fitally`, in it only the environment `staging`, and in it only `fitally-staging` and `fitally-staging-db`. Save.
3. Sign in to Dokploy as the new user, for example in a private browser window. Open "Settings", "Profile", "API/CLI Keys", "Generate New Key", and choose your organization. Copy the key.
4. Paste the key when the script asks for it. Then sign out of the private window.

The script checks the key: it must see `fitally-staging` and `fitally-staging-db`, and no other environment. If not, the script stops. It stores the key as the GitHub Actions secret `DOKPLOY_STAGING_API_KEY`.

What the staging key can and cannot do (Dokploy v0.31.11):

- It cannot see, change, deploy or delete the production app, the production database or the backup service. Dokploy checks the list of services of the user for each of these calls.
- It can change and deploy `fitally-staging`, and empty `fitally-staging-db`.
- It can read the environment variables of `fitally-staging`. They include the Google client secret, which is the same as production's.
- It can add a domain to `fitally-staging`, also your production domain. Dokploy can limit the domains of a user only with custom roles, which need a paid Dokploy license. A wrong domain on staging can break HTTPS or the routing of your production domain. It cannot read production data.
- "Create Services" is needed to set the branch of `fitally-staging`. It also lets the key make new services in the project `fitally`. A new service gets no access to the production database: the key cannot read its password.

So a bad branch can break staging, and in the worst case disturb the routing of your production domain. It cannot read or change your production data. If you see a domain that you did not add, remove it in Dokploy and make a new staging key.

## 4. Keep the backup key safe

The script wrote the private backup key to `~/fitally-backup.key`. It is the only way to read the backups. Put the file in your password manager, keep one offline copy, then delete it from your computer.

## 5. Check that it works

1. In Dokploy, wait until the first deploy of `fitally` is done. Open `https://<your domain>` and sign in.
2. In Dokploy, open the project `fitally`, the environment `staging`, and wait until the first deploy of `fitally-staging` is done. Open `https://staging.<your domain>/api/health`: it shows `"status":"ok"`. Then open `https://staging.<your domain>` and sign in.
3. In Dokploy, open `fitally-backup`, "Schedules", and run `nightly backup` once. Its last log line must be `uploaded postgres/fitally-<date and time>.dump.age`.
4. On GitHub, "Actions": re-run the newest CI run on `main`. The "Deploy to Dokploy" job must pass. (Runs from before the setup failed there, because the secrets were missing.)

From now on, each push to `main` that passes CI deploys the app. To install it on Android, open it in Chrome or Firefox and choose "Add to home screen".

To restore a backup, see [restore.md](restore.md).

## Deploy to staging

Staging runs one branch at a time. A staging deploy does not wait for CI, because the PR runs every check on its own. It never deploys production: only a push to `main` does that.

Do this once: make the label `deploy-staging` in the repository. On GitHub, open "Issues", "Labels", "New label", or run:

```sh
gh label create deploy-staging --repo dkelsen/fitness-app --description "Deploy this PR to staging"
```

To deploy a PR:

1. Add the label `deploy-staging` to the PR. The workflow "Deploy to staging" deploys the PR's branch.
2. Wait for the comment on the PR: "Deployed `<short SHA>` to `https://staging.<your domain>`". The deploy also shows in the PR as a deploy to the `staging` environment.
3. Each new push to the PR deploys it again, while the PR has the label.

If another PR has the label, the workflow takes it away from that PR and comments there: "Replaced on staging by #N". Remove the label yourself to stop the deploys on each push. Staging then keeps the last branch that was deployed.

To deploy a branch that has no PR: on GitHub, open "Actions", "Deploy to staging", "Run workflow", pick the branch and click "Run workflow". If a PR with another branch has the label, the workflow takes the label away from it. The branch must contain the file `.github/workflows/deploy-staging.yml`. If it is older than that file, merge `main` into it first.

If you push again to the branch while a deploy waits, the older run stops with success and the log line "superseded by `<newer short SHA>`". The run of the newer push deploys and comments. A manual run stops the same way when the branch gets a newer commit. Dokploy builds the newest commit of the branch anyway; run the workflow again to see that commit on staging.

The deploy fails when `https://staging.<your domain>/api/health` does not show the new short SHA after 20 minutes. Then open the staging app in Dokploy and read its deploy log.

The staging deploy and the reset below run one at a time. One more run can wait. When a third run starts, GitHub cancels the run that waits. So a waiting reset can be cancelled by a new deploy. If a reset shows as "cancelled", run it again.

## Reset the staging database

On GitHub, open "Actions", then "Reset staging database", then "Run workflow". The run takes a few minutes. It does this:

1. It empties the database `fitally-staging-db` with Dokploy's "rebuild". Dokploy stops and removes the database service, deletes its data volume (all the data), and starts the service again from the same settings. It does not make a new database: the database keeps its ID, address, user and password, so the staging app does not need new settings.
2. It deploys `fitally-staging` again, on the same branch as before. When the app starts, it applies all the migrations to the empty database, so it makes the tables again.

It acts only on staging. It gets only the ID of the staging app and the staging API key. Before it changes anything, it checks that the app and its database are in the Dokploy environment `staging`, and that the app uses that database. If a check fails, it stops and changes nothing.

Do a reset in these cases:

- You switch staging to another PR that changes the database tables. Each branch's migrations stay in the database. So a branch can see tables it does not know, or the migration tool can skip a migration of the branch that is older than the last one it applied.
- You want a fresh start.

After a reset, sign in on staging again. Workouts that you made on staging are gone from the server. If you run `scripts/setup.sh` after a reset, it changes nothing.
