#!/usr/bin/env bash
set -euo pipefail

runs="repos/$GITHUB_REPOSITORY/actions/workflows/tests-kept.yml/runs?event=pull_request&head_sha=$HEAD_SHA&per_page=100"
attempts="${POLL_ATTEMPTS:-60}"

for ((n = 1; n <= attempts; n++)); do
	if list="$(gh api "$runs")" &&
		newest="$(jq -r '.workflow_runs | max_by(.run_number) // {} | "\(.id) \(.status)"' <<<"$list")"; then
		read -r id status <<<"$newest"
		if [[ $status == completed ]] &&
			gh api --method POST "repos/$GITHUB_REPOSITORY/actions/runs/$id/rerun"; then
			echo "Started run $id of \"Tests kept\" again. It reads the reviews again."
			exit 0
		fi
		echo "Run $id is not ready for a re-run (status: $status)."
	fi
	sleep "${POLL_INTERVAL:-10}"
done

echo "Could not re-run \"Tests kept\" for $HEAD_SHA. Its result can be out of date. Re-run \"Tests kept\" by hand in GitHub Actions." >&2
exit 1
