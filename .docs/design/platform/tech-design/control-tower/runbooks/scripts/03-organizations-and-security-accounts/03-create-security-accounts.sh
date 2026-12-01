#!/usr/bin/env bash
# control-tower/runbooks/03-organizations-and-security-accounts.md — step 3.
set -euo pipefail
export AWS_PAGER=""

: "${LOG_ARCHIVE_EMAIL:?Set LOG_ARCHIVE_EMAIL}"
: "${AUDIT_EMAIL:?Set AUDIT_EMAIL}"

root_id="$(aws organizations list-roots --query 'Roots[0].Id' --output text)"
security_ou="$(aws organizations list-organizational-units-for-parent \
  --parent-id "$root_id" \
  --query "OrganizationalUnits[?Name=='Security'].Id | [0]" \
  --output text)"
if [[ "$security_ou" == "None" || -z "$security_ou" ]]; then
  printf 'Stop. Create the Security OU first.\n' >&2
  exit 1
fi

create_or_find() {
  local name="$1" email="$2"
  local existing
  existing="$(aws organizations list-accounts \
    --query "Accounts[?Email=='${email}'].Id | [0]" --output text)"
  if [[ "$existing" != "None" && -n "$existing" ]]; then
    printf '%s\n' "$existing"
    return
  fi
  local request_id
  request_id="$(aws organizations create-account \
    --email "$email" \
    --account-name "$name" \
    --query 'CreateAccountStatus.Id' \
    --output text)"
  while true; do
    local state account_id
    state="$(aws organizations describe-create-account-status \
      --create-account-request-id "$request_id" \
      --query 'CreateAccountStatus.State' --output text)"
    if [[ "$state" == "SUCCEEDED" ]]; then
      account_id="$(aws organizations describe-create-account-status \
        --create-account-request-id "$request_id" \
        --query 'CreateAccountStatus.AccountId' --output text)"
      printf '%s\n' "$account_id"
      return
    fi
    if [[ "$state" == "FAILED" ]]; then
      aws organizations describe-create-account-status \
        --create-account-request-id "$request_id" >&2
      exit 1
    fi
    sleep 10
  done
}

move_into_security() {
  local account_id="$1"
  local parent
  parent="$(aws organizations list-parents --child-id "$account_id" \
    --query 'Parents[0].Id' --output text)"
  if [[ "$parent" == "$security_ou" ]]; then
    return
  fi
  aws organizations move-account \
    --account-id "$account_id" \
    --source-parent-id "$parent" \
    --destination-parent-id "$security_ou" >/dev/null
}

log_id="$(create_or_find 'Darkfield Log Archive' "$LOG_ARCHIVE_EMAIL")"
audit_id="$(create_or_find 'Darkfield Audit' "$AUDIT_EMAIL")"
move_into_security "$log_id"
move_into_security "$audit_id"

printf 'Log archive account ID: %s\n' "$log_id"
printf 'Audit account ID: %s\n' "$audit_id"
