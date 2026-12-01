#!/usr/bin/env bash
# deployment-foundation/runbooks/07-foundation-proof.md — create install in the current account.
set -euo pipefail
export AWS_PAGER=""

: "${AWS_REGION:?}"
: "${EXECUTION_ROLE_ARN:?}"
: "${ROOT_TEMPLATE_URL:?}"
: "${PROOF_TEMPLATE_URL:?}"

stack=darkfield-foundation
changeset=install-foundation

aws cloudformation create-change-set \
  --region "$AWS_REGION" \
  --stack-name "$stack" \
  --change-set-name "$changeset" \
  --change-set-type CREATE \
  --include-nested-stacks \
  --template-url "$ROOT_TEMPLATE_URL" \
  --parameters "ParameterKey=ReleaseTemplateUrl,ParameterValue=${PROOF_TEMPLATE_URL}" \
  --role-arn "$EXECUTION_ROLE_ARN"

aws cloudformation wait change-set-create-complete \
  --region "$AWS_REGION" \
  --stack-name "$stack" \
  --change-set-name "$changeset"

aws cloudformation describe-change-set \
  --region "$AWS_REGION" \
  --stack-name "$stack" \
  --change-set-name "$changeset" \
  --query '{Status:Status,Changes:Changes}' --output json

printf 'Review the change set, then press Enter to execute (Ctrl-C to abort).\n'
read -r _

aws cloudformation execute-change-set \
  --region "$AWS_REGION" \
  --stack-name "$stack" \
  --change-set-name "$changeset"

aws cloudformation wait stack-create-complete \
  --region "$AWS_REGION" \
  --stack-name "$stack"

aws cloudformation describe-stacks --stack-name "$stack" --region "$AWS_REGION" \
  --query 'Stacks[0].[StackId,Outputs]' --output json
