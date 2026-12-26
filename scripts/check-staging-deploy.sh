#!/usr/bin/env bash
set -euo pipefail

# shellcheck source=lib/health.sh
source "$(dirname "${BASH_SOURCE[0]}")/lib/health.sh"

die() {
	echo "staging check failed: $*" >&2
	exit 1
}

[ -n "${STAGING_URL:-}" ] ||
	die "STAGING_URL is not set. Set the repository variable: gh variable set STAGING_URL --body https://staging.<your domain>"
[ -n "${SHA:-}" ] || die "SHA is not set"
[ -n "${GITHUB_REPOSITORY:-}" ] || die "GITHUB_REPOSITORY is not set"
url=${STAGING_URL%/}
short_sha=${SHA:0:7}

version=""
runs_new_sha() {
	version=$(health_version "$url")
	[ "$version" = "$short_sha" ]
}

echo "Waiting until $url/api/health shows $short_sha."
poll runs_new_sha ||
	die "$url still runs version '${version:-unknown}', not $short_sha. See the deploy log in Dokploy. If Dokploy started no deploy, check that the staging app uses the branch staging and that Autodeploy is on."
echo "Staging runs $short_sha."

open_prs=$(gh pr list --repo "$GITHUB_REPOSITORY" --state open --limit 1000 --json number,headRefOid)
prs=$(jq -r --arg sha "$SHA" '.[] | select(.headRefOid == $sha) | .number' <<<"$open_prs")
if [ -z "$prs" ]; then
	echo "No open PR has $short_sha as its newest commit, so there is no comment."
	exit 0
fi
for pr in $prs; do
	gh pr comment "$pr" --repo "$GITHUB_REPOSITORY" --body "Deployed $short_sha to $url" >/dev/null
done
