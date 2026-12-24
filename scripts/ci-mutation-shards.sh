#!/usr/bin/env bash
set -euo pipefail

count="$1"
list="${2-}"

tokens="'([^'\\\\]|\\\\.)*'|\"([^\"\\\\]|\\\\.)*\"|\`[^\`]*\`|===|!==|==|!=|&&|\\|\\||\\?\\?|\\?\\.|<=|>=|=>|[<>!{[]|\\+\\+|--|\\b(true|false)\\b|\\.[a-zA-Z]+\\("

weigh() {
	local entry="$1" path="$1" lines="1,\$p" weight
	if [[ $entry =~ ^(.*):([0-9]+)-([0-9]+)$ ]]; then
		path="${BASH_REMATCH[1]}"
		lines="${BASH_REMATCH[2]},${BASH_REMATCH[3]}p"
	fi
	weight="$(sed -n "$lines" "$path" | grep -oE "$tokens" | wc -l | tr -d ' ')" || true
	echo "$((weight > 0 ? weight : 1))"
}

loads=()
shards=()
for ((i = 0; i < count; i++)); do
	loads+=(0)
	shards+=("")
done

if [[ -n $list ]]; then
	IFS=, read -r -a files <<<"$list"
	while IFS=$'\t' read -r weight path; do
		lightest=0
		for ((i = 1; i < count; i++)); do
			if ((loads[i] < loads[lightest])); then lightest=$i; fi
		done
		loads[lightest]=$((loads[lightest] + weight))
		shards[lightest]="${shards[lightest]:+${shards[lightest]},}$path"
	done < <(
		for path in "${files[@]}"; do
			printf '%s\t%s\n' "$(weigh "$path")" "$path"
		done | sort -t $'\t' -k1,1nr -k2,2
	)
fi

for ((i = 0; i < count; i++)); do
	jq -cn --argjson shard "$((i + 1))" --argjson weight "${loads[i]}" --arg files "${shards[i]}" \
		'{shard: $shard, weight: $weight, files: $files}'
done | jq -cs .
