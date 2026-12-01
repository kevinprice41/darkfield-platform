#!/usr/bin/env bash
# management-account/runbooks/02-iam-administrator.md — step 3, only when the device itself is wrong.
# After this, run 03-create-mfa-device.sh again and then 04-enable-mfa-device.sh.

set -euo pipefail
export AWS_PAGER=""

account_id="$(aws sts get-caller-identity --query Account --output text)"

aws iam delete-virtual-mfa-device \
  --serial-number "arn:aws:iam::${account_id}:mfa/setup-admin"
