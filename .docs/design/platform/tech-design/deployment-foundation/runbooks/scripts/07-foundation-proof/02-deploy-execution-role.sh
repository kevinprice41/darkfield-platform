#!/usr/bin/env bash
# deployment-foundation/runbooks/07-foundation-proof.md — steps 2 and 3 (per target account).
set -euo pipefail
export AWS_PAGER=""

: "${AWS_REGION:?}"
: "${TEMPLATE_DIR:?}"

stack=darkfield-foundation-execution-role

aws cloudformation deploy \
  --region "$AWS_REGION" \
  --stack-name "$stack" \
  --template-file "${TEMPLATE_DIR}/execution-role.yaml" \
  --capabilities CAPABILITY_NAMED_IAM \
  --no-fail-on-empty-changeset

aws cloudformation describe-stacks --stack-name "$stack" --region "$AWS_REGION" \
  --query 'Stacks[0].Outputs' --output table
