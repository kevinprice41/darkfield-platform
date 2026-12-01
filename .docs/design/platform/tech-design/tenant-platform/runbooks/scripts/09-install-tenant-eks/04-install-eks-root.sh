#!/usr/bin/env bash
# tenant-platform/runbooks/09-install-tenant-eks.md — step 4.
set -euo pipefail
export AWS_PAGER=""

: "${AWS_REGION:?}"
: "${EXECUTION_ROLE_ARN:?}"
: "${EKS_ROOT_TEMPLATE_URL:?}"
: "${REGISTRY_TEMPLATE_URL:?}"
: "${EKS_CLUSTER_TEMPLATE_URL:?}"
: "${EKS_NODES_TEMPLATE_URL:?}"
: "${EKS_ADDONS_TEMPLATE_URL:?}"
: "${EKS_STORAGE_TEMPLATE_URL:?}"
: "${CLIENT_ID:?}"
: "${ENVIRONMENT_ID:?}"
: "${TENANT_PLATFORM_STACK:=darkfield-tenant-platform}"
: "${EDGE_STACK:=darkfield-tenant-edge}"
: "${EKS_STACK:=darkfield-tenant-eks}"
: "${KUBERNETES_VERSION:=1.31}"

out() {
  local stack="$1" key="$2"
  aws cloudformation describe-stacks \
    --stack-name "$stack" \
    --region "$AWS_REGION" \
    --query "Stacks[0].Outputs[?OutputKey=='${key}'].OutputValue" \
    --output text
}

vpc="$(out "$TENANT_PLATFORM_STACK" VpcId)"
workload_subnets="$(out "$TENANT_PLATFORM_STACK" WorkloadSubnetIds)"
endpoint_group="$(out "$TENANT_PLATFORM_STACK" EndpointGroupId)"
endpoint_client="$(out "$TENANT_PLATFORM_STACK" EndpointClientGroupId)"
cert_arn="$(out "$EDGE_STACK" CertificateArn)"

changeset="install-tenant-eks-$(date +%Y%m%d%H%M%S)"
if aws cloudformation describe-stacks --stack-name "$EKS_STACK" --region "$AWS_REGION" >/dev/null 2>&1; then
  change_set_type=UPDATE
else
  change_set_type=CREATE
fi

aws cloudformation create-change-set \
  --region "$AWS_REGION" \
  --stack-name "$EKS_STACK" \
  --change-set-name "$changeset" \
  --change-set-type "$change_set_type" \
  --include-nested-stacks \
  --template-url "$EKS_ROOT_TEMPLATE_URL" \
  --capabilities CAPABILITY_NAMED_IAM \
  --role-arn "$EXECUTION_ROLE_ARN" \
  --parameters \
    "ParameterKey=ClientId,ParameterValue=${CLIENT_ID}" \
    "ParameterKey=EnvironmentId,ParameterValue=${ENVIRONMENT_ID}" \
    "ParameterKey=KubernetesVersion,ParameterValue=${KUBERNETES_VERSION}" \
    "ParameterKey=VpcId,ParameterValue=${vpc}" \
    "ParameterKey=WorkloadSubnetIds,ParameterValue=${workload_subnets}" \
    "ParameterKey=EndpointGroupId,ParameterValue=${endpoint_group}" \
    "ParameterKey=EndpointClientGroupId,ParameterValue=${endpoint_client}" \
    "ParameterKey=CertificateArn,ParameterValue=${cert_arn}" \
    "ParameterKey=RegistryTemplateUrl,ParameterValue=${REGISTRY_TEMPLATE_URL}" \
    "ParameterKey=EksClusterTemplateUrl,ParameterValue=${EKS_CLUSTER_TEMPLATE_URL}" \
    "ParameterKey=EksNodesTemplateUrl,ParameterValue=${EKS_NODES_TEMPLATE_URL}" \
    "ParameterKey=EksAddonsTemplateUrl,ParameterValue=${EKS_ADDONS_TEMPLATE_URL}" \
    "ParameterKey=EksStorageTemplateUrl,ParameterValue=${EKS_STORAGE_TEMPLATE_URL}"

aws cloudformation wait change-set-create-complete \
  --region "$AWS_REGION" \
  --stack-name "$EKS_STACK" \
  --change-set-name "$changeset"

aws cloudformation describe-change-set \
  --region "$AWS_REGION" \
  --stack-name "$EKS_STACK" \
  --change-set-name "$changeset" \
  --query '{Status:Status,Changes:Changes}' --output json

printf 'Review the change set, then press Enter to execute (Ctrl-C to abort).\n'
read -r _

aws cloudformation execute-change-set \
  --region "$AWS_REGION" \
  --stack-name "$EKS_STACK" \
  --change-set-name "$changeset"

if [[ "$change_set_type" == "CREATE" ]]; then
  aws cloudformation wait stack-create-complete --region "$AWS_REGION" --stack-name "$EKS_STACK"
else
  aws cloudformation wait stack-update-complete --region "$AWS_REGION" --stack-name "$EKS_STACK"
fi

aws cloudformation describe-stacks --stack-name "$EKS_STACK" --region "$AWS_REGION" \
  --query 'Stacks[0].Outputs' --output table
