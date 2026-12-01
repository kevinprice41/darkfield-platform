# Tenant EKS platform (compute + public ingress)

Per-tenant private EKS cluster, ECR, Pod Identity, Mountpoint S3, Velero backup bucket, and **public HTTPS ingress** via an internet-facing ALB on the VPC public-edge subnets. Flux/Helm GitOps is designed for but not installed in this phase.

Prerequisite: [design.md](design.md) Phase A (`tenant-root`) installed. For public ingress, network **`ExposureMode` must be `public-edge`**.

## Control plane vs application edge

| Surface | Exposure |
| --- | --- |
| EKS Kubernetes API | **Private only** — no public cluster endpoint |
| Application HTTPS | **Public** — internet-facing ALB in public-edge subnets → private workload pods |

```text
Internet --HTTPS--> ALB (public-edge) --> pods on workload nodes (private)
Operator / CI ------private VPC path--> EKS API (private endpoint)
```

## Architecture

```text
Tenant account
├── VPC (public-edge + workload + endpoint + data)
│   ├── IGW route on public-edge only
│   ├── PrivateLink: Secrets, ECR, EKS, eks-auth, EC2, STS, ELBv2, S3 gateway
│   └── Subnet tags: role/elb on public-edge; role/internal-elb on workload
├── Edge
│   ├── Route 53 private zone internal.<EnvironmentDomain>
│   ├── Route 53 public zone <EnvironmentDomain> (when public-edge)
│   ├── ACM cert for app.<EnvironmentDomain> (DNS validation)
│   ├── WAFv2 regional Web ACL (managed rules + rate limit + logging)
│   └── Shield Standard (automatic on ALB); Advanced protection hook after ALB exists
├── ECR (platform + app repository pattern)
├── EKS cluster (private API)
│   ├── Node groups: system | workload | admin
│   ├── Add-ons: VPC CNI, kube-proxy, CoreDNS, Pod Identity agent, EBS CSI, Mountpoint S3 CSI
│   └── AWS Load Balancer Controller IAM + Pod Identity (controller install via Flux later)
└── Storage
    ├── Mount bucket/prefix (Mountpoint CSI)
    └── Backup bucket (Velero) + Velero IAM / Pod Identity association target
```

## Defaults (locked)

| Concern | Choice |
| --- | --- |
| Workload AWS identity | **EKS Pod Identity** (not IRSA) |
| Filesystem-style S3 | Mountpoint for Amazon S3 CSI on a dedicated mount bucket |
| Backups | Velero → dedicated backup bucket (CMK); EBS CSI snapshots where volumes exist |
| Registry | Private ECR in the tenant account; pulls via VPC endpoints |
| Node groups | `system`, `workload`, `admin` (tainted) |
| Public ingress | ALB **created by AWS Load Balancer Controller** from Kubernetes Ingress; CFN owns DNS, ACM, WAF, subnet tags, LBC IAM |
| Edge protection | WAFv2 regional Web ACL + logging; Shield Standard on ALB; optional Shield Advanced after ALB exists |
| GitOps | Flux + Helm later; leave IAM/hooks only in this phase |

## Public ingress contract

1. Network is `ExposureMode=public-edge` (IGW on public-edge route table).
2. Public-edge subnets tagged `kubernetes.io/role/elb=1`; workload tagged `kubernetes.io/role/internal-elb=1`.
3. ACM issues a regional certificate for `app.<EnvironmentDomain>` (parameterizable hostname).
4. Route 53 public zone holds the app hostname; alias to the ALB is applied when Ingress exists (Flux or operator smoke Ingress).
5. LBC runs on the `system` node group with a Pod Identity role scoped to ELBv2/EC2/ACM/WAF in this account.
6. ALB security group allows 443 from the internet (optionally tighten to known CIDRs later); node security groups allow target ports **only** from the ALB SG. Nodes have no public IPs.
7. **WAFv2** regional Web ACL is created with edge-root; Ingress associates it via `alb.ingress.kubernetes.io/wafv2-acl-arn`.
8. **Shield Standard** covers the ALB automatically. **Shield Advanced** (account subscription) can protect the ALB + public hosted zone after the ALB exists — runbook documents the association step.

CloudFormation does **not** create the ALB resource itself. Dual ownership with LBC causes drift.

## Edge protection baseline

| Control | Implementation |
| --- | --- |
| TLS | ACM cert; Ingress forces HTTPS and TLS 1.2+ via ALB attributes/annotations |
| WAF managed rules | AWSManagedRulesAmazonIpReputationList, AWSManagedRulesCommonRuleSet, AWSManagedRulesKnownBadInputsRuleSet |
| WAF rate limit | Regional rate-based rule (default 2000 req / 5 min / IP — parameterizable) |
| WAF logging | CloudWatch Logs group retained; WAF logging configuration enabled |
| Shield Standard | Automatic for ALB / Route 53 / ACM (no subscription) |
| Shield Advanced | Optional parameter `EnableShieldAdvanced`; after ALB exists, protect ALB ARN + public hosted zone |
| DNS | Public child zone only for `public-edge`; private zone for in-VPC names |
| Least surprise | Default WAF action Allow; managed rules Block; no geo-block by default (add via stack param later) |

Ingress must set:

```yaml
alb.ingress.kubernetes.io/wafv2-acl-arn: <WebACLArn from edge-root>
alb.ingress.kubernetes.io/certificate-arn: <CertificateArn>
alb.ingress.kubernetes.io/ssl-policy: ELBSecurityPolicy-TLS13-1-2-2021-06
alb.ingress.kubernetes.io/scheme: internet-facing
```

## Identity

- **Node instance role:** ECR pull, EKS worker, SSM optional later, Pod Identity agent — **no** broad S3 or ELB admin.
- **Pod Identity:** one IAM role per Kubernetes service account that needs AWS APIs (CSI drivers, Velero, LBC, product SAs).
- **IMDSv2** required on launch templates; hop limit `1` so pods cannot mint node credentials.

## Node groups

| Group | Purpose | Placement |
| --- | --- | --- |
| `system` | CNI, CSI, LBC, future Flux | Workload subnets; small; both AZs |
| `workload` | Product Deployments; ALB targets | Workload subnets; scalable |
| `admin` | Break-glass / ops jobs | Workload subnets; taint `workload=admin:NoSchedule` |

Cluster name convention: `darkfield-${ClientId}-${EnvironmentId}`.

## ECR

- Repositories follow `darkfield/${ClientId}/${EnvironmentId}/platform` and `…/app` (extend via parameters).
- Scan on push; encryption; lifecycle to expire untagged images.
- Platform examples pin digests; no mutable `:latest` in docs.

## Mountpoint S3 and backups

- **Mount bucket** separate from foundation-docs, product-documents, and backup.
- **Backup bucket** encrypt with tenant or dedicated CMK; retain policy explicit; Velero role least privilege to that bucket only.
- Document-store buckets remain reachable via Pod Identity + SDK (not Mountpoint) unless a workload opts in.

## Flux hooks (later)

- Controllers on `system` node group via HelmRelease.
- HelmReleases for LBC, Mountpoint StorageClass, Velero.
- Ingress / HTTPRoute in Git for `app.<EnvironmentDomain>` using the ACM cert ARN annotation.
- Image automation against tenant ECR.
- No long-lived cluster-admin keys in Git; EKS access entries + short-lived CI.

## Ordering

1. Phase A `tenant-root` (network/crypto/docs). Update network to `public-edge` if still `private`.
2. Edge: DNS zones + ACM + WAF (`edge-root`).
3. EKS: `eks-root` (registry, cluster, nodes, add-ons IAM, storage).
4. Operator or Flux installs LBC + sample/product Ingress (with WAF ACL + TLS policy annotations) → ALB appears in public-edge subnets.
5. Alias `app.<EnvironmentDomain>` to the ALB DNS name; optionally attach Shield Advanced protections.

## Acceptance tests

- EKS API reachable only privately; public describe endpoint fails from the internet.
- All three node groups report Ready.
- Pod Identity association can assume a test role and read a secret / list mount prefix.
- ECR pull from a test pod via PrivateLink.
- Edge Web ACL exists with managed rules + rate limit + logging enabled.
- After LBC + Ingress: ALB is `internet-facing`, associated with the Web ACL, subnets are public-edge, targets are private node/pod IPs, HTTPS with ACM succeeds.

## Relation to Phase A

| Phase A output | EKS / edge use |
| --- | --- |
| `VpcId`, workload / public-edge subnets | Cluster + ALB placement |
| `EndpointClientGroupId` / endpoint SGs | Node and endpoint access patterns |
| `TenantKeyArn` / secrets prefix | Optional secret mounts via Pod Identity |
| Document store roles/buckets | Product Pod Identity (not Mountpoint by default) |
| `EnvironmentDomain` | DNS + ACM + Ingress host |
