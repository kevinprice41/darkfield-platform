#!/usr/bin/env bash
# tenant-platform/runbooks/09-install-tenant-eks.md — step 3.
set -euo pipefail
export AWS_PAGER=""

: "${AWS_REGION:?}"
: "${EXECUTION_ROLE_ARN:?}"
: "${EDGE_ROOT_TEMPLATE_URL:?}"
: "${DNS_TEMPLATE_URL:?}"
: "${EDGE_CERTIFICATE_TEMPLATE_URL:?}"
: "${EDGE_WAF_TEMPLATE_URL:?}"
: "${CLIENT_ID:?}"
: "${ENVIRONMENT_ID:?}"
: "${ENVIRONMENT_DOMAIN:?}"
: "${TENANT_PLATFORM_STACK:=darkfield-tenant-platform}"
: "${EDGE_STACK:=darkfield-tenant-edge}"
: "${EXPOSURE_MODE:=public-edge}"
: "${APP_HOSTNAME:=}"
: "${WAF_RATE_LIMIT:=2000}"
: "${ENABLE_SHIELD_ADVANCED:=false}"

vpc="$(aws cloudformation describe-stacks \
  --stack-name "$TENANT_PLATFORM_STACK" \
  --region "$AWS_REGION" \
  --query "Stacks[0].Outputs[?OutputKey=='VpcId'].OutputValue" --output text)"

changeset="install-tenant-edge-$(date +%Y%m%d%H%M%S)"
if aws cloudformation describe-stacks --stack-name "$EDGE_STACK" --region "$AWS_REGION" >/dev/null 2>&1; then
  change_set_type=UPDATE
else
  change_set_type=CREATE
fi

params=(
  "ParameterKey=ClientId,ParameterValue=${CLIENT_ID}"
  "ParameterKey=EnvironmentId,ParameterValue=${ENVIRONMENT_ID}"
  "ParameterKey=EnvironmentDomain,ParameterValue=${ENVIRONMENT_DOMAIN}"
  "ParameterKey=VpcId,ParameterValue=${vpc}"
  "ParameterKey=ExposureMode,ParameterValue=${EXPOSURE_MODE}"
  "ParameterKey=WafRateLimit,ParameterValue=${WAF_RATE_LIMIT}"
  "ParameterKey=EnableShieldAdvanced,ParameterValue=${ENABLE_SHIELD_ADVANCED}"
  "ParameterKey=DnsTemplateUrl,ParameterValue=${DNS_TEMPLATE_URL}"
  "ParameterKey=EdgeCertificateTemplateUrl,ParameterValue=${EDGE_CERTIFICATE_TEMPLATE_URL}"
  "ParameterKey=EdgeWafTemplateUrl,ParameterValue=${EDGE_WAF_TEMPLATE_URL}"
)
if [[ -n "$APP_HOSTNAME" ]]; then
  params+=("ParameterKey=AppHostname,ParameterValue=${APP_HOSTNAME}")
fi

aws cloudformation create-change-set \
  --region "$AWS_REGION" \
  --stack-name "$EDGE_STACK" \
  --change-set-name "$changeset" \
  --change-set-type "$change_set_type" \
  --include-nested-stacks \
  --template-url "$EDGE_ROOT_TEMPLATE_URL" \
  --capabilities CAPABILITY_NAMED_IAM \
  --role-arn "$EXECUTION_ROLE_ARN" \
  --parameters "${params[@]}"

aws cloudformation wait change-set-create-complete \
  --region "$AWS_REGION" \
  --stack-name "$EDGE_STACK" \
  --change-set-name "$changeset"

aws cloudformation describe-change-set \
  --region "$AWS_REGION" \
  --stack-name "$EDGE_STACK" \
  --change-set-name "$changeset" \
  --query '{Status:Status,Changes:Changes}' --output json

printf 'Review the change set, then press Enter to execute (Ctrl-C to abort).\n'
read -r _

aws cloudformation execute-change-set \
  --region "$AWS_REGION" \
  --stack-name "$EDGE_STACK" \
  --change-set-name "$changeset"

if [[ "$change_set_type" == "CREATE" ]]; then
  aws cloudformation wait stack-create-complete --region "$AWS_REGION" --stack-name "$EDGE_STACK"
else
  aws cloudformation wait stack-update-complete --region "$AWS_REGION" --stack-name "$EDGE_STACK"
fi

aws cloudformation describe-stacks --stack-name "$EDGE_STACK" --region "$AWS_REGION" \
  --query 'Stacks[0].Outputs' --output table
