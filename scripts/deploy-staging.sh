#!/usr/bin/env bash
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

if ! [[ "$BRANCH" =~ ^[a-zA-Z0-9._/#][a-zA-Z0-9._/#-]*$ ]]; then
	die "refused: the branch name '$BRANCH' has characters that Dokploy does not allow."
fi
if ! [[ "$PR" =~ ^[0-9]+$ ]]; then
	die "refused: PR must be a number, not '$PR'."
fi

labels=$(gh pr view "$PR" --repo "$GITHUB_REPOSITORY" --json labels)
if ! jq -e --arg l "$LABEL" 'any(.labels[]; .name == $l)' <<<"$labels" >/dev/null; then
	message="Stopped: PR #$PR no longer has the label $LABEL. Another PR has staging now."
	echo "$message" >&2
	echo "::notice title=Staging deploy skipped::$message"
	exit 0
fi

newer_head() {
	local head
	head=$(git ls-remote origin "refs/heads/$BRANCH" 2>/dev/null | cut -f1 | head -n 1) || true
	[ -n "$head" ] && [ "$head" != "$SHA" ] && printf '%s' "$head"
}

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

gh pr list --repo "$GITHUB_REPOSITORY" --label "$LABEL" --state open --json number,headRefName |
	jq -r --arg pr "$PR" '.[] | select((.number | tostring) != $pr) | .number' |
	while read -r old; do
		gh pr edit "$old" --repo "$GITHUB_REPOSITORY" --remove-label "$LABEL" >/dev/null
		gh pr comment "$old" --repo "$GITHUB_REPOSITORY" --body "Replaced on staging by #$PR." >/dev/null
	done

dokploy_post application.update "$(jq -nc --arg id "$APP_ID" --arg b "$BRANCH" '{applicationId: $id, branch: $b}')" >/dev/null
dokploy_post application.deploy "$(jq -nc --arg id "$APP_ID" --arg t "$BRANCH $SHORT_SHA" '{applicationId: $id, title: $t}')" >/dev/null

echo "Deploying $BRANCH ($SHORT_SHA) to $url. Waiting until $url/api/health shows $SHORT_SHA."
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
