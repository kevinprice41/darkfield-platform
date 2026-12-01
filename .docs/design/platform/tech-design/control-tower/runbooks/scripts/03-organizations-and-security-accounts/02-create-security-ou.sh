#!/usr/bin/env bash
# control-tower/runbooks/03-organizations-and-security-accounts.md — step 2.
set -euo pipefail
export AWS_PAGER=""

root_id="$(aws organizations list-roots --query 'Roots[0].Id' --output text)"
existing="$(aws organizations list-organizational-units-for-parent \
  --parent-id "$root_id" \
  --query "OrganizationalUnits[?Name=='Security'].Id | [0]" \
  --output text)"

if [[ "$existing" != "None" && -n "$existing" ]]; then
  printf 'Security OU already exists: %s\n' "$existing"
  exit 0
fi

ou_id="$(aws organizations create-organizational-unit \
  --parent-id "$root_id" \
  --name Security \
  --query 'OrganizationalUnit.Id' \
  --output text)"
printf 'Security OU ID: %s\n' "$ou_id"
