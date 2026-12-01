# Tenant provisioning automation seam

This document is the contract a future pipeline (or Control Tower customization) must satisfy. Phase A/B do **not** ship the pipeline—only the parameters, outputs, and sequence so automation can be added without redesigning the stacks.

## Goal

Create a hosted tenant with one automated (or semi-automated) flow:

1. Vend a workload account with Account Factory into the correct OU.
2. Ensure a CloudFormation execution role exists in that account.
3. Install the published `tenant-root` release with the tenant inventory parameters (Phase A).
4. Install `edge-root` (DNS + ACM) with `ExposureMode=public-edge` on the network.
5. Install `eks-root` (registry, cluster, nodes, add-on IAM, storage).
6. Record stack outputs into the installation inventory.

Customer-path installs skip step 1–2’s Darkfield Account Factory and start at step 3 with a customer-supplied account and role.

## Inventory record (machine-readable)

Store one JSON document per tenant environment (example):

```json
{
  "clientId": "acme",
  "environmentId": "nonproduction",
  "accountId": "123456789012",
  "region": "us-east-1",
  "organizationalUnit": "Nonproduction",
  "vpcCidr": "10.64.0.0/16",
  "environmentDomain": "nonprod.acme.platform.example",
  "appHostname": "app.nonprod.acme.platform.example",
  "exposureMode": "public-edge",
  "wafRateLimit": 2000,
  "enableShieldAdvanced": false,
  "zoneA": "us-east-1a",
  "zoneB": "us-east-1b",
  "flowLogBucketArn": "arn:aws:s3:::darkfield-flow-logs-example",
  "s3PrefixListId": "pl-xxxxxxxx",
  "kubernetesVersion": "1.31",
  "executionRoleArn": "arn:aws:iam::123456789012:role/DarkfieldTenantPlatformExecution",
  "releasePrefix": "s3://darkfield-releases/tenant-platform/0.2.0/",
  "stackName": "darkfield-tenant-platform",
  "edgeStackName": "darkfield-tenant-edge",
  "eksStackName": "darkfield-tenant-eks",
  "status": "pending"
}
```

After Phase A, append outputs (`vpcId`, subnet IDs, `tenantKeyArn`, `secretsPrefix`, document bucket names, docs/product role ARNs).

After edge: `privateHostedZoneId`, `publicHostedZoneId`, `certificateArn`, `appHostname`, `webAclArn`, `webAclId`, `wafLogGroupName`.

After EKS: `clusterName`, `clusterArn`, `clusterEndpoint`, `ecrRepositoryUris`, `mountBucketName`, `backupBucketName`, `loadBalancerControllerRoleArn`, `veleroRoleArn`, node group names.

## Account Factory → install sequence

```text
1. Resolve Account Factory product / artifact / path IDs (management account, home Region)
2. Create change set from control-tower/iac/workload-account.yaml
   - ManagedOrganizationalUnit, AccountName, AccountEmail, SSO user fields
3. Wait until provisioned product AVAILABLE; resolve member account ID
4. (Optional StackSet) Ensure DarkfieldTenantPlatformExecution exists in the account
5. Publish tenant-platform templates to the regional release bucket under a version prefix
6. Install tenant-root (network + crypto + document-store) with ExposureMode=public-edge
7. Install edge-root (dns + edge-certificate)
8. Install eks-root (registry + cluster + nodes + addons + storage)
9. Write outputs back to the inventory; mark status installed
10. (Later / Flux) Install AWS Load Balancer Controller + Ingress → ALB; alias hostname
```

Do **not** deploy the full tenant roots through an OU-wide StackSet. StackSets are fine for the shared execution-role prerequisite only. Each tenant keeps its own root stack history and change sets so hosted and customer paths stay identical.

## Installer IAM

| Principal | Needs |
| --- | --- |
| Management automation (Account Factory) | Service Catalog provision product; Organizations read |
| Release publisher | `s3:PutObject` on the versioned release prefix |
| Tenant install identity | `cloudformation:*` on tenant/edge/eks root stacks; `iam:PassRole` for `DarkfieldTenantPlatformExecution` |
| `DarkfieldTenantPlatformExecution` | Permissions to create network, crypto, docs, DNS, ACM, EKS, ECR, ELB-related IAM in the tenant account |

## Idempotency and upgrades

- Re-running vend with the same account email must detect the existing account (Account Factory / Organizations) and not create a duplicate.
- Upgrades publish a **new** release prefix and UPDATE the existing stacks.
- `ClientId` and `EnvironmentId` are immutable for the life of the stacks; changing them requires a new environment install.
- Public ALB ingress requires `exposureMode: public-edge`. Updating from `private` is an in-place network stack update before edge/EKS Ingress smoke tests.

## Phase C deliverable (later)

A thin CLI or workflow that reads the inventory JSON, performs the sequence above, and exits non-zero on any failed wait. Until then, operators follow [runbooks/08-install-tenant-platform.md](runbooks/08-install-tenant-platform.md) and [runbooks/09-install-tenant-eks.md](runbooks/09-install-tenant-eks.md) manually using the same parameters and templates.
