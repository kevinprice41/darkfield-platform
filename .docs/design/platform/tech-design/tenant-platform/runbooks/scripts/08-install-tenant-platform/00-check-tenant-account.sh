#!/usr/bin/env bash
# tenant-platform/runbooks/08-install-tenant-platform.md — before you start.
set -euo pipefail
export AWS_PAGER=""

: "${AWS_REGION:?}"
: "${TENANT_ACCOUNT_ID:?Set TENANT_ACCOUNT_ID}"

account_id="$(aws sts get-caller-identity --query Account --output text)"
arn="$(aws sts get-caller-identity --query Arn --output text)"
printf '%s\n' "$arn"
if [[ "$account_id" != "$TENANT_ACCOUNT_ID" ]]; then
  printf 'Stop. Expected tenant account %s, session is %s\n' \
    "$TENANT_ACCOUNT_ID" "$account_id" >&2
  exit 1
fi
