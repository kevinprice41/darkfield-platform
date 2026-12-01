#!/usr/bin/env bash
# control-tower/runbooks/04-landing-zone.md — step 3.
set -euo pipefail
export AWS_PAGER=""

: "${AWS_REGION:?Set AWS_REGION}"
stack=darkfield-hosted-landing-zone
changeset=create-landing-zone

aws cloudformation execute-change-set \
  --stack-name "$stack" \
  --change-set-name "$changeset" \
  --region "$AWS_REGION"

printf 'Waiting for CloudFormation stack...\n'
aws cloudformation wait stack-create-complete \
  --stack-name "$stack" \
  --region "$AWS_REGION"

printf 'Waiting for Control Tower landing zone ACTIVE...\n'
while true; do
  status="$(aws controltower list-landing-zones --region "$AWS_REGION" \
    --query 'landingZones[0].status' --output text 2>/dev/null || true)"
  printf 'status=%s\n' "${status:-none}"
  if [[ "$status" == "ACTIVE" ]]; then
    break
  fi
  if [[ "$status" == "FAILED" ]]; then
    printf 'Landing zone reported FAILED.\n' >&2
    exit 1
  fi
  sleep 60
done

aws cloudformation describe-stacks --stack-name "$stack" --region "$AWS_REGION" \
  --query 'Stacks[0].Outputs' --output table
