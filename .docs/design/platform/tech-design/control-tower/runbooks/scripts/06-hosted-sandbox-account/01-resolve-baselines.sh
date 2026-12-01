#!/usr/bin/env bash
# control-tower/runbooks/06-hosted-sandbox-account.md — step 1.
set -euo pipefail
export AWS_PAGER=""
: "${AWS_REGION:?Set AWS_REGION}"

root_id="$(aws organizations list-roots --query 'Roots[0].Id' --output text)"
baseline_arn="$(aws controltower list-baselines --region "$AWS_REGION" \
  --query "baselines[?name=='AWSControlTowerBaseline'].arn | [0]" --output text)"

printf 'ROOT_ID=%s\n' "$root_id"
printf 'BASELINE_ARN=%s\n' "$baseline_arn"

printf '\nEnabled baselines (copy the Identity Center ARN and note baseline versions):\n'
aws controltower list-enabled-baselines --region "$AWS_REGION" --output json

printf '\nLanding zone details:\n'
lz_arn="$(aws controltower list-landing-zones --region "$AWS_REGION" \
  --query 'landingZones[0].arn' --output text)"
aws controltower get-landing-zone --landing-zone-identifier "$lz_arn" \
  --region "$AWS_REGION" --output json

printf '\nSet BASELINE_VERSION to the version Control Tower lists for AWSControlTowerBaseline,\n'
printf 'and IDENTITY_CENTER_ENABLED_BASELINE_ARN to the enabled IdentityCenterBaseline ARN.\n'
