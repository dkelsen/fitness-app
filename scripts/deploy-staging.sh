#!/usr/bin/env bash
# Deploy the branch of a PR to the staging app on Dokploy, and wait until it runs.
# The workflow .github/workflows/deploy-staging.yml calls it; see docs/deploy.md.
#
# Inputs, from environment variables:
#   DOKPLOY_URL, DOKPLOY_API_KEY      the Dokploy dashboard and an API key
#   DOKPLOY_STAGING_APPLICATION_ID    the staging app. Never the production app.
#   BRANCH                            the branch of the PR
#   SHA                               the last commit of that branch (full SHA)
#   PR                                the number of the PR. It has the label deploy-staging.
#   GITHUB_REPOSITORY                 owner/repo, for gh. gh needs GH_TOKEN.
#   POLL_INTERVAL, POLL_ATTEMPTS      how often and how many times to check the
#                                     health of the app; default 10 s, 120 times
#   GITHUB_OUTPUT                     optional: the script writes url=<staging URL>
# It runs in a checkout of the repository: git ls-remote origin reads the branch.
#
# application.deploy only puts the build in a queue. So the script checks
# https://<staging domain>/api/health until its version is the short SHA (the
# Dockerfile builds the version with `git rev-parse --short=7 HEAD`).
#
# The workflow sees the labels of the PR as they were when the run started. A run
# can wait in the queue while another PR gets the label. So the script first asks
# GitHub for the labels that the PR has now. If deploy-staging is not one of them,
# the run stops with success and changes nothing.
#
# A newer push to the branch can overtake this run. So before the deploy and at
# each check, the script asks GitHub (git ls-remote origin) for the last commit
# of the branch. If that is not SHA, the run stops with success: "superseded".
set -euo pipefail

# shellcheck source=lib/dokploy.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib/dokploy.sh"
# shellcheck source=lib/health.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib/health.sh"

die() {
	echo "deploy failed: $*" >&2
	exit 1
}

require_vars DOKPLOY_URL DOKPLOY_API_KEY DOKPLOY_STAGING_APPLICATION_ID BRANCH SHA PR GITHUB_REPOSITORY
APP_ID=$DOKPLOY_STAGING_APPLICATION_ID
SHORT_SHA=${SHA:0:7}
LABEL=deploy-staging

# The PR author chooses the branch name. Allow only what Dokploy allows
# (^[a-zA-Z0-9._\-/#]+$), and no leading dash. application.update does not check it.
if ! [[ "$BRANCH" =~ ^[a-zA-Z0-9._/#][a-zA-Z0-9._/#-]*$ ]]; then
	die "refused: the branch name '$BRANCH' has characters that Dokploy does not allow."
fi
if ! [[ "$PR" =~ ^[0-9]+$ ]]; then
	die "refused: PR must be a number, not '$PR'."
fi

# Stop with success if the PR lost the label while this run waited: then another
# PR has staging, and this run must not take the label back from it.
# A failed gh call fails the run; it does not count as "no label".
labels=$(gh pr view "$PR" --repo "$GITHUB_REPOSITORY" --json labels)
if ! jq -e --arg l "$LABEL" 'any(.labels[]; .name == $l)' <<<"$labels" >/dev/null; then
	message="Stopped: PR #$PR no longer has the label $LABEL. Another PR has staging now."
	echo "$message" >&2
	echo "::notice title=Staging deploy skipped::$message"
	exit 0
fi

# newer_head: print the last commit of the branch on GitHub, if it is not SHA.
newer_head() {
	local head
	head=$(git ls-remote origin "refs/heads/$BRANCH" 2>/dev/null | cut -f1 | head -n 1) || true
	[ -n "$head" ] && [ "$head" != "$SHA" ] && printf '%s' "$head"
}

# superseded HEAD: stop with success. The branch has a newer commit than SHA. Its
# own run deploys it (a push to a labelled PR starts one), and Dokploy builds the
# last commit of the branch anyway.
superseded() {
	local message="Stopped: $SHORT_SHA is superseded by ${1:0:7}, a newer commit of $BRANCH."
	echo "$message" >&2
	echo "::notice title=Staging deploy superseded::$message"
	exit 0
}

if newer=$(newer_head); then
	superseded "$newer"
fi

url=$(app_url "$APP_ID")

# Staging holds one branch at a time. Take the label from the PR that was there
# before, so that its next push does not deploy over this one.
gh pr list --repo "$GITHUB_REPOSITORY" --label "$LABEL" --state open --json number,headRefName |
	jq -r --arg pr "$PR" '.[] | select((.number | tostring) != $pr) | .number' |
	while read -r old; do
		gh pr edit "$old" --repo "$GITHUB_REPOSITORY" --remove-label "$LABEL" >/dev/null
		gh pr comment "$old" --repo "$GITHUB_REPOSITORY" --body "Replaced on staging by #$PR." >/dev/null
	done

dokploy_post application.update "$(jq -nc --arg id "$APP_ID" --arg b "$BRANCH" '{applicationId: $id, branch: $b}')" >/dev/null
dokploy_post application.deploy "$(jq -nc --arg id "$APP_ID" --arg t "$BRANCH $SHORT_SHA" '{applicationId: $id, title: $t}')" >/dev/null

echo "Deploying $BRANCH ($SHORT_SHA) to $url. Waiting until $url/api/health shows $SHORT_SHA."
# runs_new_sha: true when staging runs SHORT_SHA. Stop as superseded when the
# branch has a newer commit.
runs_new_sha() {
	version=$(health_version "$url")
	[ "$version" = "$SHORT_SHA" ] && return 0
	if newer=$(newer_head); then
		superseded "$newer"
	fi
	return 1
}
version=""
if ! poll runs_new_sha; then
	echo "Staging still runs version '${version:-unknown}', not $SHORT_SHA. See the deploy log in Dokploy." >&2
	exit 1
fi
echo "Staging runs $SHORT_SHA."
gh pr comment "$PR" --repo "$GITHUB_REPOSITORY" --body "Deployed $SHORT_SHA to $url" >/dev/null

if [ -n "${GITHUB_OUTPUT:-}" ]; then
	echo "url=$url" >>"$GITHUB_OUTPUT"
fi
