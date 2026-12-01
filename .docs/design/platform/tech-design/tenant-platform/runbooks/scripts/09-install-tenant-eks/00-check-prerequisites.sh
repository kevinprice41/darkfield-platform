#!/usr/bin/env bash
# tenant-platform/runbooks/09-install-tenant-eks.md — prerequisites.
set -euo pipefail
export AWS_PAGER=""

: "${AWS_REGION:?}"
: "${CLIENT_ID:?}"
: "${ENVIRONMENT_ID:?}"
: "${ENVIRONMENT_DOMAIN:?}"
: "${TENANT_PLATFORM_STACK:=darkfield-tenant-platform}"

acct="$(aws sts get-caller-identity --query Account --output text)"
printf 'Account: %s\nRegion: %s\n' "$acct" "$AWS_REGION"

status="$(aws cloudformation describe-stacks \
  --stack-name "$TENANT_PLATFORM_STACK" \
  --region "$AWS_REGION" \
  --query 'Stacks[0].StackStatus' --output text)"
case "$status" in
  CREATE_COMPLETE|UPDATE_COMPLETE) printf 'Phase A stack %s: %s\n' "$TENANT_PLATFORM_STACK" "$status" ;;
  *) printf 'Phase A stack %s not ready: %s\n' "$TENANT_PLATFORM_STACK" "$status" >&2; exit 1 ;;
esac

vpc="$(aws cloudformation describe-stacks \
  --stack-name "$TENANT_PLATFORM_STACK" \
  --region "$AWS_REGION" \
  --query "Stacks[0].Outputs[?OutputKey=='VpcId'].OutputValue" --output text)"
mode="$(aws cloudformation describe-stacks \
  --stack-name "$TENANT_PLATFORM_STACK" \
  --region "$AWS_REGION" \
  --query "Stacks[0].Outputs[?OutputKey=='ExposureMode'].OutputValue" --output text)"
printf 'VpcId: %s\nExposureMode: %s\nEnvironmentDomain: %s\n' "$vpc" "$mode" "$ENVIRONMENT_DOMAIN"
printf 'ClientId/EnvironmentId: %s/%s\n' "$CLIENT_ID" "$ENVIRONMENT_ID"
