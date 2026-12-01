#!/usr/bin/env bash
# management-account/runbooks/02-iam-administrator.md — step 4.
# Usage: ./06-create-account-alias.sh [alias]
# The default alias is darkfield-management. Pass a suffix when that alias is taken.

set -euo pipefail
export AWS_PAGER=""

alias_name="${1:-darkfield-management}"

aws iam create-account-alias --account-alias "$alias_name"
printf 'Sign-in URL: https://%s.signin.aws.amazon.com/console\n' "$alias_name"
