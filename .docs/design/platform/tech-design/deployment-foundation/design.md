# AWS deployment foundation

This document defines how Darkfield Engineering installs platform infrastructure in AWS so the same release works for many hosted tenants and for a customer who installs into their own account.

The setup guides under [management-account](../management-account/) and [control-tower](../control-tower/) runbooks are the operator steps. This document is the model those steps implement. Finish [Set up the AWS account](../management-account/runbooks/01-aws-account.md) and [Create the IAM administrator](../management-account/runbooks/02-iam-administrator.md) before any landing-zone work.

## Decision

| Choice | Decision |
| --- | --- |
| Hosted multi-tenant accounts | AWS Organizations + Control Tower Account Factory under the Darkfield management account |
| Product environment packaging | One versioned CloudFormation root stack per environment (account + Region) |
| Customer-owned install | Same published CloudFormation release; customer account and customer execution role; no trust to a Darkfield principal |
| Infrastructure language for this boundary | CloudFormation (not CDK, not Terraform) for the first implementation |

Control Tower belongs on the **hosted** path only. A customer who installs Darkfield into their own account does not need Darkfield’s landing zone, and Darkfield does not need membership in their organization.

## What “multi-tenant” means here

Darkfield has two different tenancy questions. Keep them separate.

### 1. Installation ownership (this document)

Who owns the AWS account and who is allowed to create or update the platform stack?

| Mode | Account | Who deploys | Who operates the stack |
| --- | --- | --- | --- |
| **Hosted tenant** | Account inside the Darkfield organization, vendored by Control Tower | Darkfield release pipeline using a deployment role in that account | Darkfield operations |
| **Customer install** | Account the customer already owns (standalone or in their org) | Customer administrator using a role they control | Customer operations |

Both modes install the **same** release artifacts. The difference is account preparation and who holds the execution role.

### 2. Application tenants (later product design)

How product data and agents isolate customers inside a running environment is a separate concern. It does not change the AWS installation model below. Do not conflate “one Kubernetes cluster serving many app tenants” with “one CloudFormation release per environment.”

### Production isolation rule

For hosted production, prefer **one client and stage → one AWS account**. That account is the billing, blast-radius, and operations boundary.

Nonproduction may share an account only when each environment still has distinct VPCs, deployment roles, keys, and endpoint identifiers. Prefer a dedicated account when those boundaries get hard to audit.

A customer install is already one account (or one account per stage) under their governance. Darkfield does not place that account in the Darkfield organization.

```text
Darkfield management account
├── Security OU
│   ├── Log archive
│   └── Audit
├── Nonproduction OU
│   └── Hosted sandbox / staging accounts  ← hosted tenants
└── Production OU
    └── Hosted production accounts         ← hosted tenants

Customer AWS account(s)                    ← outside Darkfield org
└── Same CloudFormation release            ← customer install
```

## Why CloudFormation

Landing zone, OU baselines, and Account Factory expose CloudFormation resources. The portable environment release is also CloudFormation. One change-set workflow covers hosted automation and customer console or CLI installs.

| Option | Role in this foundation |
| --- | --- |
| **CloudFormation** | Required for Control Tower resources and for the portable environment root |
| **CDK** | Not used for this boundary. It still synthesizes to CloudFormation and would force a shared bootstrap and toolchain on customer installs |
| **Terraform / AFT** | Deferred. Useful only if the team already runs an account-vending pipeline with its own state backend |

Later application modules inside an environment may use CDK if the team prefers it. They must still ship as artifacts the environment root can install without requiring the customer to run CDK.

## Release model

One publisher builds an immutable release. Two kinds of installers consume it.

```text
Publisher
  └─ uploads root + nested templates + digests to a versioned S3 prefix
        ├─ Hosted installer  → change set in hosted workload account
        └─ Customer installer → change set in customer account
```

Rules:

1. **One root template** is the entry point. Nested stacks compose the environment.
2. **Account and Region** come from the installer’s session and CloudFormation pseudo parameters, not from hard-coded IDs in the templates.
3. **Parameters** carry only environment-specific inputs (environment id, DNS names, optional existing resource ids).
4. **Execution role** lives in the target account, trusts `cloudformation.amazonaws.com`, and holds the permissions for that release. Hosted and customer roles differ only in who may assume or pass them.
5. **No Darkfield principal** is required in the customer account. If the customer blocks cross-account S3 reads, they mirror the verified release into their own bucket and point nested URLs there.

Upgrades create a change set against the existing root with a new release URL. Deleting the root retires the environment. Closing or reassigning an AWS account is a separate account-owner decision.

## Hosted path (Darkfield multi-tenant)

Use this path for environments Darkfield operates for clients.

1. Management account already exists (`darkfield-management`) with a temporary IAM administrator.
2. Enable Organizations (all features). Create the Security OU and the audit and log-archive accounts.
3. Create the Control Tower service roles, then deploy the landing zone in the home Region.
4. Replace the temporary IAM administrator with an IAM Identity Center administrator.
5. Register Nonproduction and Production OUs under Control Tower.
6. Vend each hosted tenant account with Account Factory into the correct OU.
7. Ensure a CloudFormation execution role exists in that account (StackSet for the fleet, or a one-off role for the first sandbox).
8. Hand off **account ID**, **Region**, and **execution role ARN** to the release installer.
9. Install the published environment root into that account.

Each new hosted tenant repeats steps 6–9. The landing zone and OUs are created once.

## Customer path (install in their account)

Use this path when the customer owns the AWS account and the running stack.

1. Customer selects an account and Region that meet the release prerequisites (and their own org controls, if any).
2. Customer creates a CloudFormation execution role with the permissions listed in the release manifest.
3. Customer (or Darkfield, only if they grant access) publishes or mirrors the release objects into storage that role can read.
4. Customer reviews a change set for the environment root and executes it.
5. Customer owns upgrades, rollback, and recovery on their schedule.

Darkfield’s Control Tower and Account Factory are not involved. The customer never joins the Darkfield organization for this path.

## Initial scope

Prove packaging and ownership before network, cluster, or data design.

| In scope now | Out of scope until the proof passes |
| --- | --- |
| Management account + temporary admin (setup `01`, `02`) | Private VPC and endpoints |
| Organizations, Control Tower landing zone, Identity Center admin | EKS, storage, DNS, certificates |
| Nonproduction OU + one hosted sandbox account | Production OU accounts beyond registration |
| CloudFormation execution role in the sandbox | Full client provisioning pipeline |
| Minimal proof release: root + one nested marker stack | Application runtimes and agent harness |
| Same proof release installed in a **second, independent** account (customer-path rehearsal) | Billing productization and marketplace packaging |

### Proof acceptance

1. Publish proof release `0.1.0` to a versioned S3 prefix.
2. Install it in the hosted sandbox with the hosted execution role. Record stack ID and release output.
3. Install the **same** template URLs in an independent test account with a local execution role. Record a different stack ID and the same release output.
4. Publish `0.2.0`, update both stacks through change sets, and confirm in-place update of the marker.
5. Delete both proof stacks. Confirm the sandbox account remains enrolled and org logging remains intact.
6. Only then continue with the private network and later platform stacks as nested children of the same root pattern.

## Setup sequence

Follow the ordered walkthrough in [../README.md](../README.md). Steps 1–7:

| Step | Setup guide | Templates | Outcome |
| --- | --- | --- | --- |
| 1 | [`01-aws-account`](../management-account/runbooks/01-aws-account.md) | — | Management account, root protected, home Region recorded |
| 2 | [`02-iam-administrator`](../management-account/runbooks/02-iam-administrator.md) | — | Temporary `setup-admin` with MFA |
| 3 | [`03-organizations-and-security-accounts`](../control-tower/runbooks/03-organizations-and-security-accounts.md) | — | Org + Security OU + audit + log archive |
| 4 | [`04-landing-zone`](../control-tower/runbooks/04-landing-zone.md) | [`landing-zone.yaml`](../control-tower/iac/landing-zone.yaml) | Governed home Region |
| 5 | [`05-identity-center-administrator`](../control-tower/runbooks/05-identity-center-administrator.md) | — | Named admin; remove `setup-admin` |
| 6 | [`06-hosted-sandbox-account`](../control-tower/runbooks/06-hosted-sandbox-account.md) | [`workload-ou.yaml`](../control-tower/iac/workload-ou.yaml), [`workload-account.yaml`](../control-tower/iac/workload-account.yaml) | First hosted tenant account |
| 7 | [`07-foundation-proof`](runbooks/07-foundation-proof.md) | [`execution-role.yaml`](iac/execution-role.yaml), [`environment-root.yaml`](iac/environment-root.yaml), [`environment-proof.yaml`](iac/environment-proof.yaml) | Hosted + customer-path install proven |

## Clear rules to keep

1. **Hosted multi-tenant = many accounts under Darkfield Control Tower**, not one shared production account with soft isolation.
2. **Customer install = same CloudFormation release, their account, their role**, no Darkfield org membership.
3. **One environment root stack per install.** Promote by change set to a new release URL.
4. **Handoff is always account ID + Region + execution role ARN.** Everything before that handoff is account preparation; everything after is the product release.
5. **Do not start VPC, EKS, or data templates** until the proof release has been installed both ways.
