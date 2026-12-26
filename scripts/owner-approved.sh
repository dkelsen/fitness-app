#!/usr/bin/env bash
set -euo pipefail

for name in PR_NUMBER HEAD_SHA GITHUB_REPOSITORY GITHUB_REPOSITORY_OWNER; do
	if [[ -z ${!name:-} ]]; then
		echo "Cannot read the reviews: $name is not set." >&2
		exit 2
	fi
done

if ! pages="$(gh api --paginate "repos/$GITHUB_REPOSITORY/pulls/$PR_NUMBER/reviews?per_page=100")" ||
	! last="$(jq -rs --arg owner "$GITHUB_REPOSITORY_OWNER" '
		if length == 0 or any(type != "array") then error("not a list of reviews") else add end
		| map(select(.user.login == $owner))
		| map(select(.state | IN("APPROVED", "CHANGES_REQUESTED", "DISMISSED")))
		| sort_by(.submitted_at) | last // {}
		| "\(.state) \(.commit_id)"
	' <<<"$pages")"; then
	echo "Cannot read the reviews of PR $PR_NUMBER from GitHub, so no approval counts. Run this check again." >&2
	exit 2
fi

[[ $last == "APPROVED $HEAD_SHA" ]]
