#!/usr/bin/env bash
# control-tower/runbooks/05-identity-center-administrator.md — step 2.
# Run only after the Identity Center administrator can sign in.
set -euo pipefail
export AWS_PAGER=""

arn="$(aws sts get-caller-identity --query Arn --output text)"
if [[ "$arn" == *":user/setup-admin" ]]; then
  printf 'Stop. Sign in as the Identity Center administrator first.\n' >&2
  exit 1
fi

if ! aws iam get-user --user-name setup-admin >/dev/null 2>&1; then
  printf 'setup-admin already absent.\n'
  exit 0
fi

for policy in $(aws iam list-attached-user-policies --user-name setup-admin \
  --query 'AttachedPolicies[].PolicyArn' --output text); do
  aws iam detach-user-policy --user-name setup-admin --policy-arn "$policy"
done

for policy in $(aws iam list-user-policies --user-name setup-admin \
  --query 'PolicyNames[]' --output text); do
  aws iam delete-user-policy --user-name setup-admin --policy-name "$policy"
done

for serial in $(aws iam list-mfa-devices --user-name setup-admin \
  --query 'MFADevices[].SerialNumber' --output text); do
  aws iam deactivate-mfa-device --user-name setup-admin --serial-number "$serial" || true
  aws iam delete-virtual-mfa-device --serial-number "$serial" || true
done

for key in $(aws iam list-access-keys --user-name setup-admin \
  --query 'AccessKeyMetadata[].AccessKeyId' --output text); do
  aws iam delete-access-key --user-name setup-admin --access-key-id "$key"
done

aws iam delete-login-profile --user-name setup-admin 2>/dev/null || true
aws iam delete-user --user-name setup-admin
printf 'Deleted setup-admin.\n'
