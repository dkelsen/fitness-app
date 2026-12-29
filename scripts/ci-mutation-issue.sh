#!/usr/bin/env bash
set -euo pipefail

outcome="$1"
body="$2"
title="Weekly mutation testing needs attention"

number="$(gh api --paginate "repos/$GITHUB_REPOSITORY/issues?state=open&creator=github-actions%5Bbot%5D&per_page=100" |
	jq -rs --arg title "$title" 'add | map(select(.title == $title and .pull_request == null)) | min_by(.number).number // empty')"

if [[ $outcome == success ]]; then
	if [[ -z $number ]]; then
		echo "The result is fine and no issue is open."
		exit 0
	fi
	{
		printf 'The newest run is fine.\n\n'
		cat "$body"
	} | gh issue comment "$number" --repo "$GITHUB_REPOSITORY" --body-file -
	gh issue close "$number" --repo "$GITHUB_REPOSITORY"
elif [[ -n $number ]]; then
	gh issue edit "$number" --repo "$GITHUB_REPOSITORY" --body-file "$body"
else
	gh issue create --repo "$GITHUB_REPOSITORY" --title "$title" --body-file "$body"
fi
