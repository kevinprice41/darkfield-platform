#!/usr/bin/env bash
# tenant-platform/runbooks/09-install-tenant-eks.md — step 1.
set -euo pipefail
export AWS_PAGER=""

: "${AWS_REGION:?}"
: "${EXECUTION_ROLE_ARN:?}"
: "${TENANT_ROOT_TEMPLATE_URL:?}"
: "${NETWORK_TEMPLATE_URL:?}"
: "${CRYPTO_TEMPLATE_URL:?}"
: "${DOCUMENT_STORE_TEMPLATE_URL:?}"
: "${CLIENT_ID:?}"
: "${ENVIRONMENT_ID:?}"
: "${VPC_CIDR:?}"
: "${ZONE_A:?}"
: "${ZONE_B:?}"
: "${S3_PREFIX_LIST_ID:?}"
: "${FLOW_LOG_BUCKET_ARN:?}"
: "${EXPOSURE_MODE:=public-edge}"
: "${TENANT_PLATFORM_STACK:=darkfield-tenant-platform}"

if [[ "$EXPOSURE_MODE" != "public-edge" ]]; then
  printf 'EXPOSURE_MODE must be public-edge for public ALB ingress (got %s)\n' "$EXPOSURE_MODE" >&2
  exit 1
fi

current="$(aws cloudformation describe-stacks \
  --stack-name "$TENANT_PLATFORM_STACK" \
  --region "$AWS_REGION" \
  --query "Stacks[0].Outputs[?OutputKey=='ExposureMode'].OutputValue" --output text)"

if [[ "$current" == "public-edge" ]]; then
  printf 'ExposureMode already public-edge on %s\n' "$TENANT_PLATFORM_STACK"
  exit 0
fi

changeset="enable-public-edge-$(date +%Y%m%d%H%M%S)"
aws cloudformation create-change-set \
  --region "$AWS_REGION" \
  --stack-name "$TENANT_PLATFORM_STACK" \
  --change-set-name "$changeset" \
  --change-set-type UPDATE \
  --include-nested-stacks \
  --template-url "$TENANT_ROOT_TEMPLATE_URL" \
  --capabilities CAPABILITY_NAMED_IAM \
  --role-arn "$EXECUTION_ROLE_ARN" \
  --parameters \
    "ParameterKey=ClientId,ParameterValue=${CLIENT_ID}" \
    "ParameterKey=EnvironmentId,ParameterValue=${ENVIRONMENT_ID}" \
    "ParameterKey=VpcCidr,ParameterValue=${VPC_CIDR}" \
    "ParameterKey=ZoneA,ParameterValue=${ZONE_A}" \
    "ParameterKey=ZoneB,ParameterValue=${ZONE_B}" \
    "ParameterKey=S3PrefixListId,ParameterValue=${S3_PREFIX_LIST_ID}" \
    "ParameterKey=FlowLogBucketArn,ParameterValue=${FLOW_LOG_BUCKET_ARN}" \
    "ParameterKey=ExposureMode,ParameterValue=public-edge" \
    "ParameterKey=NetworkTemplateUrl,ParameterValue=${NETWORK_TEMPLATE_URL}" \
    "ParameterKey=CryptoTemplateUrl,ParameterValue=${CRYPTO_TEMPLATE_URL}" \
    "ParameterKey=DocumentStoreTemplateUrl,ParameterValue=${DOCUMENT_STORE_TEMPLATE_URL}"

aws cloudformation wait change-set-create-complete \
  --region "$AWS_REGION" \
  --stack-name "$TENANT_PLATFORM_STACK" \
  --change-set-name "$changeset"

printf 'Review change set %s, then press Enter to execute (Ctrl-C to abort).\n' "$changeset"
read -r _

aws cloudformation execute-change-set \
  --region "$AWS_REGION" \
  --stack-name "$TENANT_PLATFORM_STACK" \
  --change-set-name "$changeset"

aws cloudformation wait stack-update-complete \
  --region "$AWS_REGION" \
  --stack-name "$TENANT_PLATFORM_STACK"

printf 'ExposureMode updated to public-edge.\n'
