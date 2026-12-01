#!/usr/bin/env bash
# tenant-platform/runbooks/08-install-tenant-platform.md — step 2.
set -euo pipefail
export AWS_PAGER=""

: "${AWS_REGION:?}"
: "${TEMPLATE_DIR:?}"

stack=darkfield-tenant-platform-execution

aws cloudformation deploy \
  --region "$AWS_REGION" \
  --stack-name "$stack" \
  --template-file "${TEMPLATE_DIR}/tenant-platform-execution-role.yaml" \
  --capabilities CAPABILITY_NAMED_IAM \
  --no-fail-on-empty-changeset

aws cloudformation describe-stacks --stack-name "$stack" --region "$AWS_REGION" \
  --query 'Stacks[0].Outputs' --output table
