#!/usr/bin/env bash
# control-tower/runbooks/04-landing-zone.md — step 4.
set -euo pipefail
export AWS_PAGER=""

: "${AWS_REGION:?Set AWS_REGION}"

aws cloudformation describe-stacks \
  --stack-name darkfield-hosted-landing-zone \
  --region "$AWS_REGION" \
  --query 'Stacks[0].[StackStatus,StackId]' --output text

aws controltower list-landing-zones --region "$AWS_REGION" --output json

lz_arn="$(aws controltower list-landing-zones --region "$AWS_REGION" \
  --query 'landingZones[0].arn' --output text)"
aws controltower get-landing-zone --landing-zone-identifier "$lz_arn" \
  --region "$AWS_REGION" \
  --query 'landingZone.{status:status,version:version}' --output json
