#!/usr/bin/env bash
# control-tower/runbooks/06-hosted-sandbox-account.md — step 4.
set -euo pipefail
export AWS_PAGER=""

: "${AWS_REGION:?}"
: "${TEMPLATE_DIR:?}"
: "${PRODUCT_ID:?}"
: "${PROVISIONING_ARTIFACT_ID:?}"
: "${PATH_ID:?}"
: "${MANAGED_OU:?}"
: "${ACCOUNT_NAME:?}"
: "${ACCOUNT_EMAIL:?}"
: "${SSO_USER_EMAIL:?}"
: "${SSO_USER_FIRST_NAME:?}"
: "${SSO_USER_LAST_NAME:?}"

stack=darkfield-account-sandbox

aws cloudformation deploy \
  --region "$AWS_REGION" \
  --stack-name "$stack" \
  --template-file "${TEMPLATE_DIR}/workload-account.yaml" \
  --parameter-overrides \
    "ProductId=${PRODUCT_ID}" \
    "ProvisioningArtifactId=${PROVISIONING_ARTIFACT_ID}" \
    "PathId=${PATH_ID}" \
    "ManagedOrganizationalUnit=${MANAGED_OU}" \
    "AccountName=${ACCOUNT_NAME}" \
    "AccountEmail=${ACCOUNT_EMAIL}" \
    "SSOUserEmail=${SSO_USER_EMAIL}" \
    "SSOUserFirstName=${SSO_USER_FIRST_NAME}" \
    "SSOUserLastName=${SSO_USER_LAST_NAME}" \
  --no-fail-on-empty-changeset

printf 'Stack outputs:\n'
aws cloudformation describe-stacks --stack-name "$stack" --region "$AWS_REGION" \
  --query 'Stacks[0].Outputs' --output table

printf 'Poll Service Catalog until AVAILABLE, then run 05-verify-sandbox.sh\n'
