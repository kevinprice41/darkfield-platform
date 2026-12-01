#!/usr/bin/env bash
# deployment-foundation/runbooks/07-foundation-proof.md — step 5.
set -euo pipefail
export AWS_PAGER=""

: "${AWS_REGION:?}"
stack=darkfield-foundation

aws cloudformation delete-stack --stack-name "$stack" --region "$AWS_REGION"
aws cloudformation wait stack-delete-complete --stack-name "$stack" --region "$AWS_REGION"
printf 'Deleted %s in %s\n' "$stack" "$(aws sts get-caller-identity --query Account --output text)"
