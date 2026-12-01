#!/usr/bin/env bash
# tenant-platform/runbooks/08-install-tenant-platform.md — step 1.
set -euo pipefail
export AWS_PAGER=""

: "${AWS_REGION:?}"
: "${CLIENT_ID:?}"
: "${ENVIRONMENT_ID:?}"

s3_pl="$(aws ec2 describe-managed-prefix-lists --region "$AWS_REGION" \
  --filters "Name=prefix-list-name,Values=com.amazonaws.${AWS_REGION}.s3" \
  --query 'PrefixLists[0].PrefixListId' --output text)"
printf 'S3_PREFIX_LIST_ID=%s\n' "$s3_pl"

if [[ -n "${FLOW_LOG_BUCKET_ARN:-}" ]]; then
  printf 'FLOW_LOG_BUCKET_ARN=%s\n' "$FLOW_LOG_BUCKET_ARN"
  exit 0
fi

bucket="darkfield-flow-logs-${CLIENT_ID}-${ENVIRONMENT_ID}-$(aws sts get-caller-identity --query Account --output text)"
if ! aws s3api head-bucket --bucket "$bucket" 2>/dev/null; then
  if [[ "$AWS_REGION" == "us-east-1" ]]; then
    aws s3api create-bucket --bucket "$bucket" --region "$AWS_REGION"
  else
    aws s3api create-bucket --bucket "$bucket" --region "$AWS_REGION" \
      --create-bucket-configuration "LocationConstraint=${AWS_REGION}"
  fi
  aws s3api put-public-access-block --bucket "$bucket" \
    --public-access-block-configuration \
    BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
fi

account_id="$(aws sts get-caller-identity --query Account --output text)"
policy="$(cat <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "AWSLogDeliveryWrite",
      "Effect": "Allow",
      "Principal": { "Service": "delivery.logs.amazonaws.com" },
      "Action": "s3:PutObject",
      "Resource": "arn:aws:s3:::${bucket}/*",
      "Condition": {
        "StringEquals": {
          "aws:SourceAccount": "${account_id}",
          "s3:x-amz-acl": "bucket-owner-full-control"
        }
      }
    },
    {
      "Sid": "AWSLogDeliveryAclCheck",
      "Effect": "Allow",
      "Principal": { "Service": "delivery.logs.amazonaws.com" },
      "Action": "s3:GetBucketAcl",
      "Resource": "arn:aws:s3:::${bucket}",
      "Condition": {
        "StringEquals": { "aws:SourceAccount": "${account_id}" }
      }
    }
  ]
}
EOF
)"
aws s3api put-bucket-policy --bucket "$bucket" --policy "$policy"
printf 'FLOW_LOG_BUCKET_ARN=arn:aws:s3:::%s\n' "$bucket"
