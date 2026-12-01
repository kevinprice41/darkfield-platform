# Deployment foundation

Portable CloudFormation release that installs the same way for a **hosted tenant** account and a **customer-owned** account.

## Design

- [design.md](design.md) — multi-tenant model, CloudFormation choice, proof acceptance

## IaC

- [iac/execution-role.yaml](iac/execution-role.yaml)
- [iac/environment-root.yaml](iac/environment-root.yaml)
- [iac/environment-proof.yaml](iac/environment-proof.yaml)

## Runbooks (walkthrough step 7)

7. [07-foundation-proof](runbooks/07-foundation-proof.md)

Scripts: [runbooks/scripts/07-foundation-proof](runbooks/scripts/07-foundation-proof)

Start from the [tech-design walkthrough](../README.md). Previous: [control-tower](../control-tower/). Next: [tenant-platform](../tenant-platform/).
