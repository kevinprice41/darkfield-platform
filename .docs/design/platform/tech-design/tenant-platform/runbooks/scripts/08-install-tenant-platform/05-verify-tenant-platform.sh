#!/usr/bin/env bash
# tenant-platform/runbooks/08-install-tenant-platform.md — step 5.
set -euo pipefail
export AWS_PAGER=""

: "${AWS_REGION:?}"
stack=darkfield-tenant-platform

out() {
  aws cloudformation describe-stacks --stack-name "$stack" --region "$AWS_REGION" \
    --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text
}

vpc_id="$(out VpcId)"
prefix="$(out SecretsPrefix)"
read_role="$(out TenantSecretsReadRoleArn)"
secret_arn="$(out BootstrapSecretArn)"

subnet_count="$(aws ec2 describe-subnets --region "$AWS_REGION" \
  --filters "Name=vpc-id,Values=${vpc_id}" \
  --query 'length(Subnets)' --output text)"
if [[ "$subnet_count" != "8" ]]; then
  printf 'Expected 8 subnets in %s, found %s\n' "$vpc_id" "$subnet_count" >&2
  exit 1
fi
printf 'VPC %s has %s subnets\n' "$vpc_id" "$subnet_count"

endpoint="$(out SecretsEndpointId)"
aws ec2 describe-vpc-endpoints --region "$AWS_REGION" --vpc-endpoint-ids "$endpoint" \
  --query 'VpcEndpoints[0].[VpcEndpointId,State,ServiceName]' --output text

creds="$(aws sts assume-role --role-arn "$read_role" --role-session-name verify-tenant-secrets \
  --query 'Credentials' --output json)"
export AWS_ACCESS_KEY_ID="$(printf '%s' "$creds" | python3 -c 'import json,sys; print(json.load(sys.stdin)["AccessKeyId"])')"
export AWS_SECRET_ACCESS_KEY="$(printf '%s' "$creds" | python3 -c 'import json,sys; print(json.load(sys.stdin)["SecretAccessKey"])')"
export AWS_SESSION_TOKEN="$(printf '%s' "$creds" | python3 -c 'import json,sys; print(json.load(sys.stdin)["SessionToken"])')"
aws secretsmanager get-secret-value --secret-id "$secret_arn" --region "$AWS_REGION" \
  --query 'Name' --output text
unset AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_SESSION_TOKEN

foundation_bucket="$(out FoundationDocsBucketName)"
product_bucket="$(out ProductDocumentsBucketName)"
aws s3api head-bucket --bucket "$foundation_bucket"
aws s3api head-bucket --bucket "$product_bucket"
printf 'FoundationDocsBucketName=%s\n' "$foundation_bucket"
printf 'ProductDocumentsBucketName=%s\n' "$product_bucket"
printf 'SecretsPrefix=%s\n' "$prefix"
printf 'Phase A verification passed.\n'
