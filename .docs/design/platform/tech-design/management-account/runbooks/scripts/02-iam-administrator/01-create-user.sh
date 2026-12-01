#!/usr/bin/env bash
# management-account/runbooks/02-iam-administrator.md — step 1.
# Creates setup-admin with a one-time console password and AdministratorAccess.
# Copy the printed password into the company vault, then delete this CloudShell session.

set -euo pipefail
export AWS_PAGER=""

account_id="$(aws sts get-caller-identity --query Account --output text)"
setup_password="Df$(openssl rand -base64 24 | tr -d '/+=\n')a1!"

aws iam create-user \
  --user-name setup-admin \
  --tags "Key=Purpose,Value=temporary-landing-zone-admin" \
  --output text \
  --query 'User.Arn'

aws iam create-login-profile \
  --user-name setup-admin \
  --password "$setup_password" \
  --password-reset-required \
  --output text \
  --query UserName

aws iam attach-user-policy \
  --user-name setup-admin \
  --policy-arn arn:aws:iam::aws:policy/AdministratorAccess

printf 'Account %s user setup-admin\nInitial password: %s\n' "$account_id" "$setup_password"
