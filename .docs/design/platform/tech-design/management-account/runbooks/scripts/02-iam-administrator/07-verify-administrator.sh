#!/usr/bin/env bash
# management-account/runbooks/02-iam-administrator.md — step 5.
# Expect AdministratorAccess, SetupAdminRequireMfa, one MFA device, and no access keys.

set -euo pipefail
export AWS_PAGER=""

aws iam get-user --user-name setup-admin --query 'User.Arn' --output text
aws iam list-attached-user-policies --user-name setup-admin --output table
aws iam list-mfa-devices --user-name setup-admin --output table
aws iam list-access-keys --user-name setup-admin --query 'AccessKeyMetadata' --output text
