# Register workload OUs and vend the sandbox

Create the Nonproduction OU, register it with Control Tower, and vend the first **hosted tenant** account through Account Factory. That sandbox is the hosted half of the foundation proof. Production OU registration is included so controls can be tried in nonproduction first; do not vend production accounts until the proof passes.

## Multi-tenant meaning in this step

| Action | Tenancy effect |
| --- | --- |
| Register Nonproduction / Production OUs | Hosted tenant accounts get a governed home |
| Vend `darkfield-sandbox` | First hosted tenant account Darkfield will operate |
| Leave customer accounts alone | Customer installs stay outside this organization |

## Before you start

Finish [Create the Identity Center administrator](05-identity-center-administrator.md). You need:

- Identity Center administrator session in the home Region
- Unique sandbox account email, for example `aws-sandbox@your-domain`
- Identity Center user email/name that will be the account’s first SSO user (can be the cloud owner)

Commands live in [scripts/06-hosted-sandbox-account](scripts/06-hosted-sandbox-account). Templates: [workload-ou.yaml](../iac/workload-ou.yaml), [workload-account.yaml](../iac/workload-account.yaml).

```bash
export AWS_REGION=us-east-1
export AWS_DEFAULT_REGION="$AWS_REGION"
export TEMPLATE_DIR="$(cd ../iac && pwd)"
```

## 1. Resolve baseline ARNs

```bash
bash scripts/06-hosted-sandbox-account/01-resolve-baselines.sh
```

Export the printed values:

```bash
export ROOT_ID=...
export BASELINE_ARN=...
export BASELINE_VERSION=...
export IDENTITY_CENTER_ENABLED_BASELINE_ARN=...
```

## 2. Register Nonproduction and Production

```bash
export OU_NAME=Nonproduction
bash scripts/06-hosted-sandbox-account/02-deploy-workload-ou.sh

export OU_NAME=Production
bash scripts/06-hosted-sandbox-account/02-deploy-workload-ou.sh
```

Record the Nonproduction `AccountFactoryTarget` output. You need it for Account Factory.

## 3. Resolve Account Factory product IDs

```bash
bash scripts/06-hosted-sandbox-account/03-resolve-account-factory.sh
```

Export `PRODUCT_ID`, `PROVISIONING_ARTIFACT_ID`, and `PATH_ID`.

## 4. Vend the sandbox account

```bash
export MANAGED_OU='Nonproduction (ou-xxxx-xxxxxxxx)'   # from step 2
export ACCOUNT_NAME=darkfield-sandbox
export ACCOUNT_EMAIL='aws-sandbox@your-domain'
export SSO_USER_EMAIL='cloud-owner@your-domain'
export SSO_USER_FIRST_NAME=Cloud
export SSO_USER_LAST_NAME=Owner
bash scripts/06-hosted-sandbox-account/04-vend-sandbox.sh
```

Wait until the provisioned product is `AVAILABLE`, then:

```bash
bash scripts/06-hosted-sandbox-account/05-verify-sandbox.sh
```

Record:

```text
Sandbox account ID:
Nonproduction OU:
AccountFactoryTarget:
SSO user email:
```

## Hosted handoff

The installer for a hosted tenant needs only:

```text
Account ID:
Region:
Execution role ARN:   # created in the next guide
```

The next instruction, [Install the foundation proof](../../deployment-foundation/runbooks/07-foundation-proof.md), creates that role and installs the same CloudFormation release in this sandbox **and** in an independent customer-path account.
