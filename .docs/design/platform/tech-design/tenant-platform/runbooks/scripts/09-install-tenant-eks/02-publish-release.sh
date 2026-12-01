#!/usr/bin/env bash
# tenant-platform/runbooks/09-install-tenant-eks.md — step 2.
set -euo pipefail
export AWS_PAGER=""

: "${AWS_REGION:?}"
: "${RELEASE_BUCKET:?}"
: "${RELEASE_PREFIX:?}"
: "${TEMPLATE_DIR:?}"

files=(
  network.yaml
  crypto.yaml
  document-store.yaml
  tenant-root.yaml
  dns.yaml
  edge-certificate.yaml
  edge-waf.yaml
  edge-root.yaml
  registry.yaml
  eks-cluster.yaml
  eks-nodes.yaml
  eks-addons-aws.yaml
  eks-storage.yaml
  eks-root.yaml
)

for f in "${files[@]}"; do
  aws s3 cp "${TEMPLATE_DIR}/${f}" "s3://${RELEASE_BUCKET}/${RELEASE_PREFIX}/${f}"
done

base="https://s3.${AWS_REGION}.amazonaws.com/${RELEASE_BUCKET}/${RELEASE_PREFIX}"
printf 'NETWORK_TEMPLATE_URL=%s/network.yaml\n' "$base"
printf 'CRYPTO_TEMPLATE_URL=%s/crypto.yaml\n' "$base"
printf 'DOCUMENT_STORE_TEMPLATE_URL=%s/document-store.yaml\n' "$base"
printf 'TENANT_ROOT_TEMPLATE_URL=%s/tenant-root.yaml\n' "$base"
printf 'DNS_TEMPLATE_URL=%s/dns.yaml\n' "$base"
printf 'EDGE_CERTIFICATE_TEMPLATE_URL=%s/edge-certificate.yaml\n' "$base"
printf 'EDGE_WAF_TEMPLATE_URL=%s/edge-waf.yaml\n' "$base"
printf 'EDGE_ROOT_TEMPLATE_URL=%s/edge-root.yaml\n' "$base"
printf 'REGISTRY_TEMPLATE_URL=%s/registry.yaml\n' "$base"
printf 'EKS_CLUSTER_TEMPLATE_URL=%s/eks-cluster.yaml\n' "$base"
printf 'EKS_NODES_TEMPLATE_URL=%s/eks-nodes.yaml\n' "$base"
printf 'EKS_ADDONS_TEMPLATE_URL=%s/eks-addons-aws.yaml\n' "$base"
printf 'EKS_STORAGE_TEMPLATE_URL=%s/eks-storage.yaml\n' "$base"
printf 'EKS_ROOT_TEMPLATE_URL=%s/eks-root.yaml\n' "$base"
