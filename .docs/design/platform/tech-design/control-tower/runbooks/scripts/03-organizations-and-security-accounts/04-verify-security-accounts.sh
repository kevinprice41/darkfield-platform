#!/usr/bin/env bash
# control-tower/runbooks/03-organizations-and-security-accounts.md — step 4.
set -euo pipefail
export AWS_PAGER=""

root_id="$(aws organizations list-roots --query 'Roots[0].Id' --output text)"
security_ou="$(aws organizations list-organizational-units-for-parent \
  --parent-id "$root_id" \
  --query "OrganizationalUnits[?Name=='Security'].Id | [0]" \
  --output text)"

printf 'Organization:\n'
aws organizations describe-organization \
  --query 'Organization.[Id,FeatureSet]' --output text

printf 'Security OU accounts:\n'
aws organizations list-accounts-for-parent \
  --parent-id "$security_ou" \
  --query 'Accounts[].[Id,Name,Email,Status]' --output table

printf 'Landing zones (expect none yet):\n'
aws controltower list-landing-zones --region "${AWS_REGION}" \
  --query 'landingZones' --output json
