#!/usr/bin/env bash
# control-tower/runbooks/03-organizations-and-security-accounts.md — step 1.
set -euo pipefail
export AWS_PAGER=""

if aws organizations describe-organization >/dev/null 2>&1; then
  printf 'Organization already exists.\n'
else
  aws organizations create-organization --feature-set ALL >/dev/null
  printf 'Created organization with all features.\n'
fi

aws organizations describe-organization \
  --query 'Organization.[Id,MasterAccountId,FeatureSet]' --output text
aws organizations list-roots --query 'Roots[0].[Id,Name]' --output text
