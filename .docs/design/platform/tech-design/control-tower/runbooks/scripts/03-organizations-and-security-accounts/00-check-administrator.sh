#!/usr/bin/env bash
# control-tower/runbooks/03-organizations-and-security-accounts.md — before you start.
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

: "${AWS_REGION:?Set AWS_REGION to the home Region}"
printf 'Region %s\n' "$AWS_REGION"
