#!/usr/bin/env bash
# management-account/runbooks/02-iam-administrator.md — step 6.
# Run in CloudShell after signing in as setup-admin. Exits non-zero for any other caller.

set -euo pipefail
export AWS_PAGER=""

arn="$(aws sts get-caller-identity --query Arn --output text)"
account_id="$(aws sts get-caller-identity --query Account --output text)"
expected="arn:aws:iam::${account_id}:user/setup-admin"

printf '%s\n' "$arn"

if [[ "$arn" != "$expected" ]]; then
  printf 'Stop. Sign in as setup-admin. Expected %s\n' "$expected" >&2
  exit 1
fi
