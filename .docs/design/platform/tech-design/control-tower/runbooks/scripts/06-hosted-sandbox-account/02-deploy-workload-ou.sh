#!/usr/bin/env bash
# control-tower/runbooks/06-hosted-sandbox-account.md — step 2.
set -euo pipefail
export AWS_PAGER=""

: "${AWS_REGION:?Set AWS_REGION}"
: "${TEMPLATE_DIR:?Set TEMPLATE_DIR}"
: "${ROOT_ID:?Set ROOT_ID}"
: "${OU_NAME:?Set OU_NAME to Nonproduction or Production}"
: "${BASELINE_ARN:?Set BASELINE_ARN}"
: "${BASELINE_VERSION:?Set BASELINE_VERSION}"
: "${IDENTITY_CENTER_ENABLED_BASELINE_ARN:?Set IDENTITY_CENTER_ENABLED_BASELINE_ARN}"

stack="darkfield-ou-$(printf '%s' "$OU_NAME" | tr '[:upper:]' '[:lower:]')"

aws cloudformation deploy \
  --region "$AWS_REGION" \
  --stack-name "$stack" \
  --template-file "${TEMPLATE_DIR}/workload-ou.yaml" \
  --parameter-overrides \
    "RootId=${ROOT_ID}" \
    "Name=${OU_NAME}" \
    "BaselineArn=${BASELINE_ARN}" \
    "BaselineVersion=${BASELINE_VERSION}" \
    "IdentityCenterEnabledBaselineArn=${IDENTITY_CENTER_ENABLED_BASELINE_ARN}" \
  --no-fail-on-empty-changeset

aws cloudformation describe-stacks --stack-name "$stack" --region "$AWS_REGION" \
  --query 'Stacks[0].Outputs' --output table
