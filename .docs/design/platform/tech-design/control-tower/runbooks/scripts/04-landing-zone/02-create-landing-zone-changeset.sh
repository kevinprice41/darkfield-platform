#!/usr/bin/env bash
# control-tower/runbooks/04-landing-zone.md — step 2.
set -euo pipefail
export AWS_PAGER=""

: "${AWS_REGION:?Set AWS_REGION}"
: "${LOG_ARCHIVE_ACCOUNT_ID:?Set LOG_ARCHIVE_ACCOUNT_ID}"
: "${AUDIT_ACCOUNT_ID:?Set AUDIT_ACCOUNT_ID}"
: "${TEMPLATE_DIR:?Set TEMPLATE_DIR to platform/tech-design/cloudformation}"

template="${TEMPLATE_DIR}/landing-zone.yaml"
stack=darkfield-hosted-landing-zone
changeset=create-landing-zone

if aws cloudformation describe-stacks --stack-name "$stack" >/dev/null 2>&1; then
  printf 'Stack %s already exists. Inspect it before creating another change set.\n' "$stack" >&2
  aws cloudformation describe-stacks --stack-name "$stack" \
    --query 'Stacks[0].[StackStatus,StackId]' --output text
  exit 1
fi

aws cloudformation create-change-set \
  --stack-name "$stack" \
  --change-set-name "$changeset" \
  --change-set-type CREATE \
  --template-body "file://${template}" \
  --parameters \
    "ParameterKey=AuditAccountId,ParameterValue=${AUDIT_ACCOUNT_ID}" \
    "ParameterKey=LogArchiveAccountId,ParameterValue=${LOG_ARCHIVE_ACCOUNT_ID}" \
  --capabilities CAPABILITY_NAMED_IAM \
  --region "$AWS_REGION"

aws cloudformation wait change-set-create-complete \
  --stack-name "$stack" \
  --change-set-name "$changeset" \
  --region "$AWS_REGION"

aws cloudformation describe-change-set \
  --stack-name "$stack" \
  --change-set-name "$changeset" \
  --region "$AWS_REGION" \
  --query '{Status:Status,Changes:Changes}' --output json

printf 'Review the change set, then run 03-execute-landing-zone.sh\n'
