#!/usr/bin/env bash
# tenant-platform/runbooks/09-install-tenant-eks.md — step 5.
set -euo pipefail
export AWS_PAGER=""

: "${AWS_REGION:?}"
: "${CLIENT_ID:?}"
: "${ENVIRONMENT_ID:?}"
: "${TENANT_PLATFORM_STACK:=darkfield-tenant-platform}"
: "${EDGE_STACK:=darkfield-tenant-edge}"
: "${EKS_STACK:=darkfield-tenant-eks}"

out() {
  local stack="$1" key="$2"
  aws cloudformation describe-stacks \
    --stack-name "$stack" \
    --region "$AWS_REGION" \
    --query "Stacks[0].Outputs[?OutputKey=='${key}'].OutputValue" \
    --output text
}

cluster="$(out "$EKS_STACK" ClusterName)"
endpoint="$(out "$EKS_STACK" ClusterEndpoint)"
lbc_role="$(out "$EKS_STACK" LoadBalancerControllerRoleArn)"
mount_bucket="$(out "$EKS_STACK" MountBucketName)"
backup_bucket="$(out "$EKS_STACK" BackupBucketName)"
cert_arn="$(out "$EDGE_STACK" CertificateArn)"
app_host="$(out "$EDGE_STACK" AppHostname)"
web_acl_arn="$(out "$EDGE_STACK" WebACLArn)"
waf_log_group="$(out "$EDGE_STACK" WafLogGroupName)"
public_subnets="$(out "$TENANT_PLATFORM_STACK" PublicEdgeSubnetIds)"
exposure="$(out "$TENANT_PLATFORM_STACK" ExposureMode)"

printf 'Cluster: %s\nEndpoint: %s\n' "$cluster" "$endpoint"
printf 'ExposureMode: %s\nAppHostname: %s\nCertificateArn: %s\n' "$exposure" "$app_host" "$cert_arn"
printf 'WebACLArn: %s\nWafLogGroup: %s\n' "$web_acl_arn" "$waf_log_group"
printf 'LBC role: %s\nMount: %s\nBackup: %s\n' "$lbc_role" "$mount_bucket" "$backup_bucket"

if [[ "$exposure" != "public-edge" ]]; then
  printf 'FAIL: ExposureMode is %s (need public-edge)\n' "$exposure" >&2
  exit 1
fi

ep_access="$(aws eks describe-cluster --name "$cluster" --region "$AWS_REGION" \
  --query 'cluster.resourcesVpcConfig.{public:endpointPublicAccess,private:endpointPrivateAccess}' \
  --output json)"
printf 'API access: %s\n' "$ep_access"
public_api="$(aws eks describe-cluster --name "$cluster" --region "$AWS_REGION" \
  --query 'cluster.resourcesVpcConfig.endpointPublicAccess' --output text)"
if [[ "$public_api" != "False" && "$public_api" != "false" ]]; then
  printf 'FAIL: EKS endpointPublicAccess must be false\n' >&2
  exit 1
fi

for ng in system workload admin; do
  status="$(aws eks describe-nodegroup --cluster-name "$cluster" --nodegroup-name "$ng" \
    --region "$AWS_REGION" --query 'nodegroup.status' --output text)"
  printf 'Node group %s: %s\n' "$ng" "$status"
  if [[ "$status" != "ACTIVE" ]]; then
    printf 'FAIL: node group %s not ACTIVE\n' "$ng" >&2
    exit 1
  fi
done

assoc="$(aws eks list-pod-identity-associations --cluster-name "$cluster" --region "$AWS_REGION" \
  --query "associations[?serviceAccount=='aws-load-balancer-controller'].associationId" \
  --output text)"
if [[ -z "$assoc" || "$assoc" == "None" ]]; then
  printf 'FAIL: missing Pod Identity association for aws-load-balancer-controller\n' >&2
  exit 1
fi
printf 'LBC Pod Identity association: %s\n' "$assoc"

aws s3api head-bucket --bucket "$mount_bucket" >/dev/null
aws s3api head-bucket --bucket "$backup_bucket" >/dev/null
printf 'Mount and backup buckets reachable.\n'

cert_status="$(aws acm describe-certificate --certificate-arn "$cert_arn" --region "$AWS_REGION" \
  --query 'Certificate.Status' --output text)"
printf 'ACM status: %s\n' "$cert_status"
if [[ "$cert_status" != "ISSUED" ]]; then
  printf 'WARN: certificate not ISSUED yet (DNS validation / NS delegation may be pending)\n' >&2
fi

if [[ -z "$web_acl_arn" || "$web_acl_arn" == "None" ]]; then
  printf 'FAIL: WebACLArn missing from edge stack\n' >&2
  exit 1
fi
waf_id="$(aws wafv2 list-web-acls --scope REGIONAL --region "$AWS_REGION" \
  --query "WebACLs[?ARN=='${web_acl_arn}'].Id | [0]" --output text)"
if [[ -z "$waf_id" || "$waf_id" == "None" ]]; then
  printf 'FAIL: Web ACL not found in Region\n' >&2
  exit 1
fi
printf 'WAF Web ACL present: %s\n' "$waf_id"

aws logs describe-log-groups --region "$AWS_REGION" \
  --log-group-name-prefix "$waf_log_group" \
  --query "logGroups[?logGroupName=='${waf_log_group}'].logGroupName" \
  --output text | grep -qx "$waf_log_group"
printf 'WAF log group present: %s\n' "$waf_log_group"
printf 'Shield Standard: automatic for internet-facing ALB once Ingress creates it.\n'

IFS=',' read -r -a subnet_ids <<< "$public_subnets"
elb_tag_key='kubernetes.io/role/elb'
for sid in "${subnet_ids[@]}"; do
  tag="$(aws ec2 describe-tags --region "$AWS_REGION" \
    --filters "Name=resource-id,Values=${sid}" "Name=key,Values=${elb_tag_key}" \
    --query 'Tags[0].Value' --output text)"
  printf 'Subnet %s %s=%s\n' "$sid" "$elb_tag_key" "$tag"
  if [[ "$tag" != "1" ]]; then
    printf 'FAIL: public-edge subnet missing %s=1\n' "$elb_tag_key" >&2
    exit 1
  fi
done

printf '\nVerification passed (AWS side). Next: install AWS Load Balancer Controller + Ingress\n'
printf '(include wafv2-acl-arn=%s and TLS policy annotations),\n' "$web_acl_arn"
printf 'confirm ALB is internet-facing in public-edge subnets with Web ACL attached,\n'
printf 'then alias %s to the ALB.\n' "$app_host"
