#!/usr/bin/env bash
# tenant-platform/runbooks/08-install-tenant-platform.md — step 4.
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
: "${EXPOSURE_MODE:=private}"

stack=darkfield-tenant-platform
changeset="install-tenant-platform-$(date +%Y%m%d%H%M%S)"

if aws cloudformation describe-stacks --stack-name "$stack" --region "$AWS_REGION" >/dev/null 2>&1; then
  change_set_type=UPDATE
else
  change_set_type=CREATE
fi

aws cloudformation create-change-set \
  --region "$AWS_REGION" \
  --stack-name "$stack" \
  --change-set-name "$changeset" \
  --change-set-type "$change_set_type" \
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
    "ParameterKey=ExposureMode,ParameterValue=${EXPOSURE_MODE}" \
    "ParameterKey=NetworkTemplateUrl,ParameterValue=${NETWORK_TEMPLATE_URL}" \
    "ParameterKey=CryptoTemplateUrl,ParameterValue=${CRYPTO_TEMPLATE_URL}" \
    "ParameterKey=DocumentStoreTemplateUrl,ParameterValue=${DOCUMENT_STORE_TEMPLATE_URL}"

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

if [[ "$change_set_type" == "CREATE" ]]; then
  aws cloudformation wait stack-create-complete --region "$AWS_REGION" --stack-name "$stack"
else
  aws cloudformation wait stack-update-complete --region "$AWS_REGION" --stack-name "$stack"
fi

aws cloudformation describe-stacks --stack-name "$stack" --region "$AWS_REGION" \
  --query 'Stacks[0].Outputs' --output table
