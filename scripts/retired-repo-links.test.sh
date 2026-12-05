#!/usr/bin/env bash
# Keep this consumer's documentation scan runnable, bounded, and required.
set -euo pipefail

root="$(CDPATH='' cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
yq -o=json '.' "$root/.github/workflows/ci.yaml" >"$work/ci.json"
if [[ -f "$root/.github/retired-repo-links.json" ]]; then
  cp "$root/.github/retired-repo-links.json" "$work/config.json"
else
  printf 'null\n' >"$work/config.json"
fi
jq -n --slurpfile ci "$work/ci.json" --slurpfile config "$work/config.json" \
  '{ci:$ci[0],config:$config[0]}' >"$work/bundle.json"

# The released workflow owns the scanner's failure controls. This guard checks
# the caller's documentation scope, permissions, and required CI wiring.
guard() {
  jq -e '
    def runnable: .if == null and (.["continue-on-error"] // false) == false;
    .ci as $ci | $ci.jobs["validate-retired-links"] as $job |
    $ci.jobs.lint as $lint | $ci.jobs["ci-required-checks"] as $required |
    if .config != {version:1,repositories:["devantler-tech/reusable-workflows"],paths:["README.md","AGENTS.md"],exceptions:[]}
    then error("consumer scope must be explicit and bounded")
    elif $ci.permissions != {contents:"read"} or $job == null or $job.permissions != {contents:"read"} or
      ($job | runnable | not) or $job.needs != null or
      ($job | tostring | test("secrets|github[.]token|create-github-app-token";"i"))
    then error("consumer scan must execute without write credentials")
    elif (($job.uses // "") | test("^devantler-tech/[.]github/[.]github/workflows/validate-retired-repo-links[.]yaml@[0-9a-f]{40}$") | not) or
      $job.with != null or $job.steps != null
    then error("consumer must call the released workflow with default inputs")
    elif ($lint | runnable | not) or
      ([$lint.steps[]? | select(runnable and .run == "bash scripts/retired-repo-links.test.sh")] | length) != 1
    then error("consumer wiring guard must run in lint")
    elif (["always()", "${{ always() }}"] | index($required.if)) == null or
      ($required.needs | index("validate-retired-links")) == null or ($required.needs | index("lint")) == null or
      ($required.steps | any(.with["job-results"] ==
        ($required.needs | map("${{ needs.\(.).result }}") | join(" ")))) != true
    then error("consumer scan must gate required CI")
    else true end' "$1" >/dev/null
}

guard "$work/bundle.json"
count=0
while IFS=$'\t' read -r label mutation diagnostic; do
  jq "$mutation" "$work/bundle.json" >"$work/mutated.json"
  if guard "$work/mutated.json" >"$work/result" 2>&1; then
    echo "FAIL: $label was accepted" >&2
    exit 1
  fi
  grep -qF "$diagnostic" "$work/result"
  count=$((count + 1))
done <<'CASES'
missing config	.config=null	explicit and bounded
broadened scope	.config.paths += ["."]	explicit and bounded
historical bypass	.config.exceptions=[{}]	explicit and bounded
skipped job	.ci.jobs["validate-retired-links"].if="false"	execute without write
write access	.ci.jobs["validate-retired-links"].permissions.contents="write"	execute without write
fixture override	.ci.jobs["validate-retired-links"].with={"catalogue-fixture":true}	default inputs
floating release	.ci.jobs["validate-retired-links"].uses |= sub("@[0-9a-f]{40}$";"@main")	released workflow
workflow bypass	.ci.jobs["validate-retired-links"] |= del(.uses) | .ci.jobs["validate-retired-links"].steps=[{run:"echo PASS"}]	released workflow
lost wiring guard	.ci.jobs.lint.steps |= map(select(.run != "bash scripts/retired-repo-links.test.sh"))	guard must run
skipped aggregate	.ci.jobs["ci-required-checks"].if="false"	gate required CI
lost aggregate condition	del(.ci.jobs["ci-required-checks"].if)	gate required CI
lost aggregation	.ci.jobs["ci-required-checks"].needs |= map(select(. != "validate-retired-links"))	gate required CI
lost result	.ci.jobs["ci-required-checks"].steps |= map(if .with["job-results"] then .with["job-results"] |= gsub("needs.validate-retired-links.result";"needs.other.result") else . end)	gate required CI
lost lint result	.ci.jobs["ci-required-checks"].steps |= map(if .with["job-results"] then .with["job-results"] |= gsub("needs.lint.result";"needs.other.result") else . end)	gate required CI
masked lint result	.ci.jobs["ci-required-checks"].steps[0].with["job-results"] |= sub("needs[.]lint[.]result";"needs.lint.result && true")	gate required CI
masked scan result	.ci.jobs["ci-required-checks"].steps[0].with["job-results"] |= sub("needs[.]validate-retired-links[.]result";"needs.validate-retired-links.result && true")	gate required CI
CASES
echo "PASS: consumer wiring rejects $count independent regressions"
