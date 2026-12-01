#!/usr/bin/env bash
# management-account/runbooks/02-iam-administrator.md — step 1 recovery.
# setup-admin already exists and has no console password. Sets a one-time password,
# attaches AdministratorAccess, and prints the password.

set -euo pipefail
export AWS_PAGER=""

account_id="$(aws sts get-caller-identity --query Account --output text)"
setup_password="Df$(openssl rand -base64 24 | tr -d '/+=\n')a1!"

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
