# Platform tech design

Walk these modules in order. Each module keeps its own design notes, IaC, and runbooks. Later platform work adds a new folder here; it does not dump into an existing module unless it belongs there.

## Walkthrough (initial scope)

Complete each runbook before opening the next. Scripts for a runbook live beside it under `runbooks/scripts/<same-name>/`.

| Step | Runbook | Module | What you get |
| --- | --- | --- | --- |
| 1 | [Set up the AWS account](management-account/runbooks/01-aws-account.md) | [management-account](management-account/) | `darkfield-management`, root protected, home Region |
| 2 | [Create the IAM administrator](management-account/runbooks/02-iam-administrator.md) | [management-account](management-account/) | Temporary `setup-admin` with MFA |
| 3 | [Create the organization and security accounts](control-tower/runbooks/03-organizations-and-security-accounts.md) | [control-tower](control-tower/) | Organizations, Security OU, audit + log archive |
| 4 | [Deploy the Control Tower landing zone](control-tower/runbooks/04-landing-zone.md) | [control-tower](control-tower/) | One org landing zone |
| 5 | [Create the Identity Center administrator](control-tower/runbooks/05-identity-center-administrator.md) | [control-tower](control-tower/) | Named admin; remove `setup-admin` |
| 6 | [Register workload OUs and vend the sandbox](control-tower/runbooks/06-hosted-sandbox-account.md) | [control-tower](control-tower/) | OUs + first hosted tenant account |
| 7 | [Install the foundation proof](deployment-foundation/runbooks/07-foundation-proof.md) | [deployment-foundation](deployment-foundation/) | Dual-path CFN install proof |
| 8 | [Install tenant platform](tenant-platform/runbooks/08-install-tenant-platform.md) | [tenant-platform](tenant-platform/) | Per-tenant VPC, secrets/KMS, document store |
| 9 | [Install tenant EKS + edge](tenant-platform/runbooks/09-install-tenant-eks.md) | [tenant-platform](tenant-platform/) | DNS/ACM/WAF/Shield, private EKS, ECR, public ALB ingress path |

Read [deployment-foundation/design.md](deployment-foundation/design.md) for hosted vs customer install. Read [tenant-platform/design.md](tenant-platform/design.md) before step 8 (includes how Control Tower differs from the per-tenant foundation). Read [tenant-platform/design-eks.md](tenant-platform/design-eks.md) before step 9.

## Modules

| Module | Responsibility | Add here when… |
| --- | --- | --- |
| [management-account](management-account/) | First AWS account and bootstrap admin | Changing root / temporary admin procedures |
| [control-tower](control-tower/) | Org landing zone, Account Factory, OUs | Changing how Darkfield vends or governs accounts |
| [deployment-foundation](deployment-foundation/) | Portable release / dual-path install proof | Changing the shared CFN install contract |
| [tenant-platform](tenant-platform/) | Per-tenant VPC, crypto, docs, DNS/ACM, EKS, public ALB ingress | Changing what every tenant account gets |

## Conventions

- Global step numbers stay unique across modules.
- Each module has design, `iac/`, and `runbooks/`.
- New work gets a new module folder and a row in this README.
