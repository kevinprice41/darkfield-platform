#!/usr/bin/env bash
# management-account/runbooks/02-iam-administrator.md — before you start.
# Run in the root user's CloudShell session. Exits non-zero for any other caller.

set -euo pipefail
export AWS_PAGER=""

arn="$(aws sts get-caller-identity --query Arn --output text)"
account_id="$(aws sts get-caller-identity --query Account --output text)"
expected="arn:aws:iam::${account_id}:root"

printf '%s\n' "$arn"

if [[ "$arn" != "$expected" ]]; then
  printf 'Stop. Sign in as the root user. Expected %s\n' "$expected" >&2
  exit 1
fi
