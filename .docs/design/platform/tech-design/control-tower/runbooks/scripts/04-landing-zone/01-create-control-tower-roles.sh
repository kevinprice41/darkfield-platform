#!/usr/bin/env bash
# control-tower/runbooks/04-landing-zone.md — step 1.
# Run from this script directory so the JSON policy files resolve.
set -euo pipefail
export AWS_PAGER=""
here="$(cd "$(dirname "$0")" && pwd)"

create_role_if_missing() {
  local name="$1" trust="$2"
  if aws iam get-role --role-name "$name" >/dev/null 2>&1; then
    printf 'Role exists: %s\n' "$name"
    return
  fi
  aws iam create-role \
    --role-name "$name" \
    --path /service-role/ \
    --assume-role-policy-document "file://${here}/${trust}" >/dev/null
  printf 'Created role: %s\n' "$name"
}

create_role_if_missing AWSControlTowerAdmin trust-controltower.json
aws iam put-role-policy \
  --role-name AWSControlTowerAdmin \
  --policy-name AWSControlTowerAdminPolicy \
  --policy-document "file://${here}/admin-inline-policy.json"
aws iam attach-role-policy \
  --role-name AWSControlTowerAdmin \
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSControlTowerServiceRolePolicy

create_role_if_missing AWSControlTowerCloudTrailRole trust-cloudtrail.json
aws iam put-role-policy \
  --role-name AWSControlTowerCloudTrailRole \
  --policy-name AWSControlTowerCloudTrailRolePolicy \
  --policy-document "file://${here}/cloudtrail-inline-policy.json"

create_role_if_missing AWSControlTowerStackSetRole trust-cloudformation.json
aws iam put-role-policy \
  --role-name AWSControlTowerStackSetRole \
  --policy-name AWSControlTowerStackSetRolePolicy \
  --policy-document "file://${here}/stackset-inline-policy.json"

printf 'Control Tower service roles ready.\n'
aws iam get-role --role-name AWSControlTowerAdmin --query 'Role.Arn' --output text
aws iam get-role --role-name AWSControlTowerCloudTrailRole --query 'Role.Arn' --output text
aws iam get-role --role-name AWSControlTowerStackSetRole --query 'Role.Arn' --output text
