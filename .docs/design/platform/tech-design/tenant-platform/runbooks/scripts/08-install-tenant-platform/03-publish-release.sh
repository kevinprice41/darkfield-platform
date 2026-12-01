#!/usr/bin/env bash
# tenant-platform/runbooks/08-install-tenant-platform.md — step 3.
set -euo pipefail
export AWS_PAGER=""

: "${AWS_REGION:?}"
: "${RELEASE_BUCKET:?}"
: "${RELEASE_PREFIX:?}"
: "${TEMPLATE_DIR:?}"

for f in network.yaml crypto.yaml document-store.yaml tenant-root.yaml; do
  aws s3 cp "${TEMPLATE_DIR}/${f}" "s3://${RELEASE_BUCKET}/${RELEASE_PREFIX}/${f}"
done

base="https://s3.${AWS_REGION}.amazonaws.com/${RELEASE_BUCKET}/${RELEASE_PREFIX}"
printf 'NETWORK_TEMPLATE_URL=%s/network.yaml\n' "$base"
printf 'CRYPTO_TEMPLATE_URL=%s/crypto.yaml\n' "$base"
printf 'DOCUMENT_STORE_TEMPLATE_URL=%s/document-store.yaml\n' "$base"
printf 'TENANT_ROOT_TEMPLATE_URL=%s/tenant-root.yaml\n' "$base"
