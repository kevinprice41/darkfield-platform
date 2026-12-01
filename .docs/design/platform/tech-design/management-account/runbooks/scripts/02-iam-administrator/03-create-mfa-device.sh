#!/usr/bin/env bash
# management-account/runbooks/02-iam-administrator.md — step 3, create the device.
# Prints the authenticator seed. Store it in the company vault, then add it to the authenticator.

set -euo pipefail
export AWS_PAGER=""

seed_file="$(mktemp)"
trap 'rm -f "$seed_file"' EXIT

aws iam create-virtual-mfa-device \
  --virtual-mfa-device-name setup-admin \
  --bootstrap-method Base32StringSeed \
  --outfile "$seed_file" \
  --output text \
  --query 'VirtualMFADevice.SerialNumber'

seed="$(tr -d '\n' < "$seed_file")"
printf 'Authenticator seed: %s\n' "$seed"
printf '%s\n' "$seed" | bash "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/03-show-qr.sh"
