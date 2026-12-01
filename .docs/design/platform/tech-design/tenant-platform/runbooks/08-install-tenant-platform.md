# Install tenant platform (Phase A)

Walkthrough **step 8**. Deploy the tenant-platform release into a workload account: execution role, then nested `tenant-root` (network + crypto + **document store**). Use the Control Tower **sandbox** from step 6, or any Nonproduction tenant account.

This is the per-tenant foundation. It is **not** another Control Tower landing zone—the org landing zone already exists from step 4.

Phase A delivers VPC (with reserved public-edge subnets, EKS/ECR PrivateLink endpoints, and ELB subnet tags), Secrets Manager endpoint, S3 gateway, tenant secrets KMS, secrets roles, and per-tenant foundation-docs + product-documents buckets. For public ALB ingress, install with `EXPOSURE_MODE=public-edge` (or update before step 9). DNS, ACM, and EKS are [step 9](09-install-tenant-eks.md).

Automation contract: [../automation.md](../automation.md).

## Before you start

Finish [Register workload OUs and vend the sandbox](../../control-tower/runbooks/06-hosted-sandbox-account.md) (and preferably [foundation proof](../../deployment-foundation/runbooks/07-foundation-proof.md)). You need:

- Session in the **target tenant account** (sandbox or dedicated tenant)
- Home Region
- Two AZs in that Region
- An S3 bucket the publisher can write (release artifacts) and a flow-log destination bucket ARN the tenant account may use
- Templates under [../iac](../iac)

```bash
export AWS_REGION=us-east-1
export AWS_DEFAULT_REGION="$AWS_REGION"
export TEMPLATE_DIR="$(cd ../iac && pwd)"
export CLIENT_ID=demo
export ENVIRONMENT_ID=sandbox
export VPC_CIDR=10.64.0.0/16
export ZONE_A=us-east-1a
export ZONE_B=us-east-1b
export EXPOSURE_MODE=private
export RELEASE_BUCKET='your-darkfield-release-bucket'
export RELEASE_PREFIX='tenant-platform/0.1.0'
```

Confirm the account:

```bash
export TENANT_ACCOUNT_ID='123456789012'   # sandbox / tenant account
bash scripts/08-install-tenant-platform/00-check-tenant-account.sh
```

## 1. Resolve the S3 prefix list and flow-log bucket

```bash
bash scripts/08-install-tenant-platform/01-prepare-network-inputs.sh
```

Export the printed `S3_PREFIX_LIST_ID` and `FLOW_LOG_BUCKET_ARN` (the script can create a retained flow-log bucket in this account when `FLOW_LOG_BUCKET_ARN` is unset).

## 2. Deploy the execution role

```bash
bash scripts/08-install-tenant-platform/02-deploy-execution-role.sh
export EXECUTION_ROLE_ARN="$(aws cloudformation describe-stacks \
  --stack-name darkfield-tenant-platform-execution \
  --query "Stacks[0].Outputs[?OutputKey=='ExecutionRoleArn'].OutputValue" \
  --output text)"
```

## 3. Publish nested templates

```bash
bash scripts/08-install-tenant-platform/03-publish-release.sh
# exports NETWORK_TEMPLATE_URL, CRYPTO_TEMPLATE_URL, DOCUMENT_STORE_TEMPLATE_URL, TENANT_ROOT_TEMPLATE_URL
```

Grant the tenant account (or execution role) `s3:GetObject` on the release prefix before installing.

## 4. Install tenant-root

```bash
bash scripts/08-install-tenant-platform/04-install-tenant-root.sh
```

Review the change set, then confirm. Record all stack outputs.

## 5. Verify Phase A

```bash
bash scripts/08-install-tenant-platform/05-verify-tenant-platform.sh
```

Checks: VPC exists with eight subnets; Secrets endpoint available; bootstrap secret readable after assuming the read role.

## Acceptance record

```text
Tenant account ID:
ClientId:
EnvironmentId:
ExposureMode: private
Stack: darkfield-tenant-platform
VpcId:
WorkloadSubnetIds:
PublicEdgeSubnetIds:
SecretsEndpointId:
TenantKeyArn:
SecretsPrefix:
FoundationDocsBucketName:
ProductDocumentsBucketName:
FoundationDocsPublisherRoleArn:
ProductDocumentServiceRoleArn:
Release prefix:
```

Copy these into the tenant inventory (see [automation.md](../automation.md)). Phase B will consume `VpcId`, public-edge subnets, and `EnvironmentDomain` for Route 53 / ACM / ALB.
