#!/usr/bin/env bash
# management-account/runbooks/02-iam-administrator.md — step 3, enable the device.
# Run immediately after two fresh authenticator codes. Retries use the same script.

set -euo pipefail
export AWS_PAGER=""

account_id="$(aws sts get-caller-identity --query Account --output text)"

read -r -p "First code: " code1
read -r -p "Second code: " code2

aws iam enable-mfa-device \
  --user-name setup-admin \
  --serial-number "arn:aws:iam::${account_id}:mfa/setup-admin" \
  --authentication-code1 "$code1" \
  --authentication-code2 "$code2"

unset code1 code2
