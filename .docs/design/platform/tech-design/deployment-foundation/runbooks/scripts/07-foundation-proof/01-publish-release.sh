#!/usr/bin/env bash
# deployment-foundation/runbooks/07-foundation-proof.md — step 1.
set -euo pipefail
export AWS_PAGER=""

: "${AWS_REGION:?}"
: "${RELEASE_BUCKET:?}"
: "${RELEASE_PREFIX:?}"
: "${TEMPLATE_DIR:?}"

aws s3 cp "${TEMPLATE_DIR}/environment-proof.yaml" \
  "s3://${RELEASE_BUCKET}/${RELEASE_PREFIX}/environment-proof.yaml"
aws s3 cp "${TEMPLATE_DIR}/environment-root.yaml" \
  "s3://${RELEASE_BUCKET}/${RELEASE_PREFIX}/environment-root.yaml"

base="https://s3.${AWS_REGION}.amazonaws.com/${RELEASE_BUCKET}/${RELEASE_PREFIX}"
printf 'ROOT_TEMPLATE_URL=%s/environment-root.yaml\n' "$base"
printf 'PROOF_TEMPLATE_URL=%s/environment-proof.yaml\n' "$base"
