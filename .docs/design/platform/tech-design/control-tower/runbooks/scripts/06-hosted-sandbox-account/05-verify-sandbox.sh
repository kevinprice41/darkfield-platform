#!/usr/bin/env bash
# control-tower/runbooks/06-hosted-sandbox-account.md — step 5.
set -euo pipefail
export AWS_PAGER=""
: "${AWS_REGION:?}"
: "${ACCOUNT_EMAIL:?}"

aws servicecatalog describe-provisioned-product \
  --name darkfield-account-sandbox --region "$AWS_REGION" --output json

account_id="$(aws organizations list-accounts \
  --query "Accounts[?Email=='${ACCOUNT_EMAIL}'].Id | [0]" --output text)"
printf 'Sandbox account ID: %s\n' "$account_id"
aws organizations describe-account --account-id "$account_id" --output json
aws organizations list-parents --child-id "$account_id" --output json
