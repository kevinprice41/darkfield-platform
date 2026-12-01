# Tenant platform

Per-tenant VPC, secrets/KMS, document store, DNS/ACM edge, and EKS with public ALB ingress. Designed so Account Factory plus an install pipeline can automate tenant creation later.

Control Tower provides the **org** landing zone and vends the account. This module fills that account.

## Design

- [design.md](design.md) — contract, CT vs tenant foundation, components
- [design-eks.md](design-eks.md) — EKS, Pod Identity, ECR, Mountpoint/Velero, public ALB ingress
- [automation.md](automation.md) — inventory JSON and Account Factory → install sequence

## IaC

### Phase A

- [iac/tenant-root.yaml](iac/tenant-root.yaml) — nested entry point
- [iac/network.yaml](iac/network.yaml) — VPC, subnets, endpoints, ELB tags, flow logs
- [iac/crypto.yaml](iac/crypto.yaml) — secrets KMS + Secrets Manager roles
- [iac/document-store.yaml](iac/document-store.yaml) — per-tenant docs + product document buckets
- [iac/tenant-platform-execution-role.yaml](iac/tenant-platform-execution-role.yaml)

### Phase B (edge + EKS)

- [iac/edge-root.yaml](iac/edge-root.yaml) — DNS + ACM + WAF
- [iac/dns.yaml](iac/dns.yaml) — private + public hosted zones
- [iac/edge-certificate.yaml](iac/edge-certificate.yaml) — ACM for app hostname
- [iac/edge-waf.yaml](iac/edge-waf.yaml) — WAFv2 Web ACL, rate limit, logging; Shield Advanced hook
- [iac/eks-root.yaml](iac/eks-root.yaml) — nested EKS entry point
- [iac/registry.yaml](iac/registry.yaml) — tenant ECR
- [iac/eks-cluster.yaml](iac/eks-cluster.yaml) — private cluster
- [iac/eks-nodes.yaml](iac/eks-nodes.yaml) — system / workload / admin node groups
- [iac/eks-addons-aws.yaml](iac/eks-addons-aws.yaml) — managed add-ons + LBC / CSI / Velero IAM
- [iac/eks-storage.yaml](iac/eks-storage.yaml) — mount + backup buckets

## Runbooks

| Step | Runbook |
| --- | --- |
| 8 | [08-install-tenant-platform](runbooks/08-install-tenant-platform.md) |
| 9 | [09-install-tenant-eks](runbooks/09-install-tenant-eks.md) |

Start from the [tech-design walkthrough](../README.md). Previous: [deployment-foundation](../deployment-foundation/).
