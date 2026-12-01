# Control Tower

Hosted multi-tenant account structure: organization, **one** landing zone, Identity Center, workload OUs, and Account Factory.

### Landing zone ≠ per-tenant platform

The Control Tower landing zone governs the **organization** (Security OU, audit/log accounts, baselines, Account Factory). It does **not** create each tenant’s VPC, S3 document store, secrets, or ALB. Those install into each workload account via [tenant-platform](../tenant-platform/).

Customer installs never join this organization. See [deployment-foundation/design.md](../deployment-foundation/design.md).

## IaC

- [iac/landing-zone.yaml](iac/landing-zone.yaml)
- [iac/workload-ou.yaml](iac/workload-ou.yaml)
- [iac/workload-account.yaml](iac/workload-account.yaml)

## Runbooks (walkthrough steps 3–6)

3. [03-organizations-and-security-accounts](runbooks/03-organizations-and-security-accounts.md)
4. [04-landing-zone](runbooks/04-landing-zone.md)
5. [05-identity-center-administrator](runbooks/05-identity-center-administrator.md)
6. [06-hosted-sandbox-account](runbooks/06-hosted-sandbox-account.md)

Scripts live under [runbooks/scripts](runbooks/scripts) with matching step numbers. Later modules reuse [iac/workload-account.yaml](iac/workload-account.yaml) when vending more tenant accounts.

Start from the [tech-design walkthrough](../README.md). Previous: [management-account](../management-account/). Next: [deployment-foundation](../deployment-foundation/), then [tenant-platform](../tenant-platform/).
