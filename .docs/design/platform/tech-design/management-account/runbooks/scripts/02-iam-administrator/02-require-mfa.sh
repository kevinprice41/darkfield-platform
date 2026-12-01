#!/usr/bin/env bash
# management-account/runbooks/02-iam-administrator.md — step 2.
# Attaches SetupAdminRequireMfa. Upload this directory so the policy file sits beside this script.

set -euo pipefail
export AWS_PAGER=""

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
account_id="$(aws sts get-caller-identity --query Account --output text)"
policy_arn="arn:aws:iam::${account_id}:policy/SetupAdminRequireMfa"

aws iam create-policy \
  --policy-name SetupAdminRequireMfa \
  --description "Deny setup-admin actions unless the session used MFA." \
  --policy-document "file://${script_dir}/setup-admin-require-mfa.json"

aws iam attach-user-policy \
  --user-name setup-admin \
  --policy-arn "$policy_arn"

printf 'Attached %s\n' "$policy_arn"
