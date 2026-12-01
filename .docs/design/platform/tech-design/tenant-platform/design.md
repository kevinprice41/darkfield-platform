# Tenant platform

Per-tenant AWS foundation installed into each Control Tower–vendored workload account: private VPC, crypto (KMS + Secrets Manager), **document store (S3)**, Route 53 / ACM edge, and a **private EKS cluster with public ALB ingress**. The same CloudFormation release model installs for hosted tenants and for a customer who supplies their own account.

## Control Tower landing zone vs tenant foundation

These are easy to confuse. They are different layers.

| | **Control Tower landing zone** | **Tenant platform (this module)** |
| --- | --- | --- |
| How many? | **One** for the Darkfield organization | **One install per tenant account** |
| Where? | Management account + Security OU (audit, log archive) | Inside each workload / tenant account |
| What it does | Org governance, guardrails, Identity Center, Account Factory, OU baselines | VPC, secrets, KMS, document buckets, DNS/ACM, EKS, ECR |
| Creates tenant VPCs? | No | Yes |
| Creates tenant S3 docs? | No | Yes |

Control Tower **enrolls** each tenant account (baselines, logging, SSO). It does **not** provision that account’s application network or storage. After Account Factory returns an account ID, automation (or runbooks 08–09) installs this release into that account.

```text
Control Tower landing zone (once)
  └── Account Factory vends tenant account A, B, C…
        └── tenant-platform release in each account (this module)
              network + crypto + document-store
              → edge (DNS/ACM) + EKS (compute + public ALB ingress)
```

## Boundary

| Layer | Owner | Responsibility |
| --- | --- | --- |
| Control Tower / Account Factory | Hosted cloud team | Vend and govern the **account** |
| Tenant platform release | Platform team | Versioned CloudFormation root + nested stacks **inside** that account |
| Product workloads | Product / client teams | Consume stack outputs (subnets, roles, buckets, secrets prefix, cluster, Ingress host) |

Future automation is: **vend account → install this release with tenant parameters** (see [automation.md](automation.md)).

## Tenant contract

One **client + stage** → one preferred dedicated account → one `tenant-platform` root stack (Phase A), then `edge-root` + `eks-root` (Phase B compute).

### Inventory inputs (automation parameters)

| Field | Example | Use |
| --- | --- | --- |
| `ClientId` | `acme` | Tags, secrets path, role names, cluster name |
| `EnvironmentId` | `nonproduction` | Tags, secrets path |
| `VpcCidr` | `10.64.0.0/16` | Non-overlapping /16 |
| `EnvironmentDomain` | `nonprod.acme.platform.example` | DNS + ACM + Ingress host |
| `ExposureMode` | `private` \| `public-edge` | **`public-edge` required** for public ALB ingress |
| `ZoneA` / `ZoneB` | `us-east-1a` / `us-east-1b` | Two AZs |
| `FlowLogBucketArn` | `arn:aws:s3:::…` | VPC flow log destination |
| `S3PrefixListId` | `pl-…` | Regional S3 managed prefix list |
| `AppHostname` | `app.nonprod.acme.platform.example` | ACM + Ingress (defaults to `app.<EnvironmentDomain>`) |

See [automation.md](automation.md) for the machine-readable inventory shape and Account Factory → install sequence.

### Stable outputs (consumers and automation)

Phase A: `VpcId`, workload / endpoint / data / public-edge subnet IDs, security group IDs, S3 and Secrets endpoint IDs, `TenantKeyArn`, `SecretsPrefix`, secrets role ARNs, document buckets/roles.

Phase B edge: private/public zone IDs, certificate ARN, app hostname, Web ACL ARN/ID, WAF log group name.

Phase B EKS: cluster name/ARN/endpoint, node group names, ECR URIs, mount/backup bucket names, LBC role ARN, Velero role ARN.

## Components

| Component | Phase | Behavior |
| --- | --- | --- |
| **VPC** | A | Private IPv4, two AZs; workload, endpoint, data, and public-edge /20 pairs; no NAT; Secrets + S3 endpoints; EKS/ECR/STS/EC2/ELB interface endpoints; flow logs; ELB subnet tags |
| **KMS (secrets)** | A | Tenant CMK with rotation for Secrets Manager |
| **Secrets Manager** | A | Prefix `/darkfield/${ClientId}/${EnvironmentId}/`; CMK; read and admin roles |
| **Document store** | A | Per-tenant foundation docs + product-documents buckets + docs KMS + roles |
| **Route 53** | B | Private zone `internal.<EnvironmentDomain>`; public zone when `public-edge` |
| **ACM** | B | Regional cert for the app hostname; DNS validation |
| **WAF + Shield** | B | Regional WAFv2 Web ACL (managed rules, rate limit, logging); Shield Standard on ALB; optional Shield Advanced after ALB exists |
| **EKS + ECR** | B | Private cluster; system/workload/admin node groups; Pod Identity; Mountpoint + Velero buckets; LBC IAM |
| **ALB (ingress)** | B | Internet-facing ALB **created by AWS Load Balancer Controller** from Kubernetes Ingress; associated with the tenant Web ACL |

Document storage is part of this module (`document-store.yaml`), installed with every tenant.

VPN / Site-to-Site / Client VPN are out of scope for this module.

Full compute design: [design-eks.md](design-eks.md).

## Exposure modes

- **`private`** — No internet gateway route. Public-edge subnets exist (reserved address space) but have no IGW path. Suitable for Phase A only; **not** sufficient for public ALB ingress.
- **`public-edge`** — Internet gateway + routes on the public-edge route table only. Workload, endpoint, and data tables stay private. **Required** before public Ingress works.

## Phased delivery

1. **Phase A** — `network.yaml`, `crypto.yaml`, `document-store.yaml`, `tenant-root.yaml`, runbook 08, automation seam.
2. **Phase B** — DNS/ACM (`edge-root`), EKS/ECR/storage (`eks-root`), runbook 09. Public ALB via LBC + Ingress.
3. **Phase C** — Provisioning script/pipeline: inventory JSON → Account Factory → install Phase A → edge → EKS.

## Security baseline

1. No default route from workload, endpoint, or data subnets.
2. Endpoint and client security groups allow only the documented 443 paths (client → endpoint SG, client → S3 prefix list).
3. Secrets endpoint policy limits `GetSecretValue` to principals in this account.
4. Tenant secrets key and documents key policies are account-scoped; IAM on the managed roles grants use.
5. Foundation-docs and product-documents buckets are versioned, TLS-only, public access blocked, SSE-KMS.
6. Publisher role cannot write the product-documents bucket; product role cannot write foundation `technical/` (and sibling) prefixes beyond its IAM.
7. EKS API endpoint is private; application traffic enters only via ALB on public-edge.
8. Nodes use IMDSv2 (hop limit 1); apps use Pod Identity, not the node role.
9. ALB → node SG only; no public IPs on nodes.
10. Public HTTPS path is fronted by WAFv2 (managed rules + rate limit + logging); Shield Standard on the ALB.

## Relation to other modules

- [deployment-foundation](../deployment-foundation/) — portable release / dual-path ownership model this module follows.
- [control-tower](../control-tower/) — **one** org landing zone + Account Factory; vends the account this release fills.
