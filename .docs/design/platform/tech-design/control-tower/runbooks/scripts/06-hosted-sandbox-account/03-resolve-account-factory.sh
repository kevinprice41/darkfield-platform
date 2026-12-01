#!/usr/bin/env bash
# control-tower/runbooks/06-hosted-sandbox-account.md — step 3.
set -euo pipefail
export AWS_PAGER=""
: "${AWS_REGION:?Set AWS_REGION}"

printf 'Account Factory products:\n'
aws servicecatalog search-products --region "$AWS_REGION" --output json

product_id="$(aws servicecatalog search-products --region "$AWS_REGION" \
  --query "ProductViewDetails[?ProductViewSummary.Name=='AWS Control Tower Account Factory'].ProductViewSummary.ProductId | [0]" \
  --output text)"
if [[ "$product_id" == "None" || -z "$product_id" ]]; then
  product_id="$(aws servicecatalog search-products --region "$AWS_REGION" \
    --query 'ProductViewDetails[0].ProductViewSummary.ProductId' --output text)"
fi

printf 'PRODUCT_ID=%s\n' "$product_id"

aws servicecatalog list-provisioning-artifacts \
  --product-id "$product_id" --region "$AWS_REGION" --output table
aws servicecatalog list-launch-paths \
  --product-id "$product_id" --region "$AWS_REGION" --output table

printf '\nExport PRODUCT_ID, PROVISIONING_ARTIFACT_ID (ACTIVE artifact), and PATH_ID.\n'
