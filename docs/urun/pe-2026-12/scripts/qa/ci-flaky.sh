#!/usr/bin/env bash
# Last ~30 CI runs on main: per e2e shard job, the Playwright summary (passed / flaky / failed) and the flaky test names. REST only.
set -u
OUT=/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/pe/qa/out/ci
mkdir -p "$OUT/logs"
gh api "repos/seaevill/Aloni/actions/workflows/421197795/runs?branch=main&event=push&per_page=30" \
  --jq '.workflow_runs[] | [.id, .run_attempt, .conclusion, .head_sha[0:7], .created_at] | @tsv' > "$OUT/runs.tsv"
: > "$OUT/summary.tsv"
while IFS=$'\t' read -r run attempt concl sha created; do
  # all attempts of the run (a re-run keeps the run id and bumps run_attempt)
  for a in $(seq 1 "$attempt"); do
    gh api "repos/seaevill/Aloni/actions/runs/$run/attempts/$a/jobs?per_page=50" --jq '.jobs[] | [.id, .name, .conclusion] | @tsv' 2>/dev/null |
    while IFS=$'\t' read -r job name jc; do
      case "$name" in e2e*|static*) ;; *) continue ;; esac
      f="$OUT/logs/$run-$a-$job.log"
      [ -s "$f" ] || gh api "repos/seaevill/Aloni/actions/jobs/$job/logs" > "$f" 2>/dev/null
      sum=$(grep -oE '[0-9]+ (passed|flaky|failed|skipped)( \([0-9.]+[ms]\))?$' "$f" | sed 's/ ([^)]*)//' | sort | uniq | tr '\n' ' ')
      vit=$(grep -E 'Tests +[0-9]+' "$f" | tail -2 | sed 's/^.*Z //' | tr '\n' ' ')
      printf '%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\n' "$run" "$a" "$sha" "$created" "$name" "$jc" "$sum" "$vit" >> "$OUT/summary.tsv"
    done
  done
done < "$OUT/runs.tsv"
echo "runs: $(wc -l < "$OUT/runs.tsv"), jobs: $(wc -l < "$OUT/summary.tsv")"
