# Install the foundation proof

Prove that one CloudFormation release installs cleanly as a **hosted tenant** and as a **customer install**. This is the acceptance gate from [AWS deployment foundation](../design.md). Do not start VPC, EKS, or data templates until both paths succeed.

## What you are proving

| Path | Account | Role | Expectation |
| --- | --- | --- | --- |
| **Hosted tenant** | `darkfield-sandbox` in the Darkfield org | `DarkfieldFoundationExecution` in that account | Stack ID A, release `0.1.0` |
| **Customer install** | Independent account you control (not in the Darkfield org) | Local execution role in that account | Stack ID B ≠ A, release `0.1.0` |

Same published template URLs. No trust from the customer account to a Darkfield principal.

Templates:

- [execution-role.yaml](../iac/execution-role.yaml)
- [environment-proof.yaml](../iac/environment-proof.yaml)
- [environment-root.yaml](../iac/environment-root.yaml)

Scripts: [scripts/07-foundation-proof](scripts/07-foundation-proof).

## Before you start

Finish [Register workload OUs and vend the sandbox](../../control-tower/runbooks/06-hosted-sandbox-account.md). Also prepare:

- An S3 bucket in the home Region for release objects (management or shared tooling account is fine)
- Credentials that can assume into the sandbox (Identity Center / AWSControlTowerExecution / account admin)
- A second AWS account for the customer-path rehearsal, with an administrator session

```bash
export AWS_REGION=us-east-1
export AWS_DEFAULT_REGION="$AWS_REGION"
export TEMPLATE_DIR="$(cd ../iac && pwd)"
export RELEASE_BUCKET='your-darkfield-release-bucket'
export RELEASE_PREFIX='releases/0.1.0'
```

## 1. Publish the proof release

From a session that can write the release bucket:

```bash
bash scripts/07-foundation-proof/01-publish-release.sh
```

The script uploads `environment-proof.yaml` and `environment-root.yaml` under `$RELEASE_PREFIX` and prints the HTTPS URLs. Record them.

## 2. Hosted path — execution role and install

In the **sandbox account** session:

```bash
bash scripts/07-foundation-proof/02-deploy-execution-role.sh
export EXECUTION_ROLE_ARN='arn:aws:iam::SANDBOX:role/DarkfieldFoundationExecution'
export ROOT_TEMPLATE_URL='https://s3.REGION.amazonaws.com/BUCKET/releases/0.1.0/environment-root.yaml'
export PROOF_TEMPLATE_URL='https://s3.REGION.amazonaws.com/BUCKET/releases/0.1.0/environment-proof.yaml'
bash scripts/07-foundation-proof/03-install-root.sh
```

Grant the sandbox account (or its execution role) `s3:GetObject` on the release prefix before installing. Record stack ID and `Release` output.

## 3. Customer path — independent account

Sign in to the **independent** account. Create the same execution role, grant it read access to the release objects (or mirror the two templates into a bucket in that account and use those URLs), then:

```bash
bash scripts/07-foundation-proof/02-deploy-execution-role.sh
export EXECUTION_ROLE_ARN='arn:aws:iam::CUSTOMER:role/DarkfieldFoundationExecution'
# same published URLs, or mirrored customer URLs
bash scripts/07-foundation-proof/03-install-root.sh
```

Record a **different** stack ID and the **same** release output `0.1.0`.

## 4. Upgrade both to 0.2.0

1. Edit `environment-proof.yaml` so the marker value is `0.2.0`.
2. Publish under `releases/0.2.0`.
3. In each account, run an UPDATE change set on `darkfield-foundation` with the new root and nested URLs:

```bash
export RELEASE_PREFIX='releases/0.2.0'
bash scripts/07-foundation-proof/01-publish-release.sh
export ROOT_TEMPLATE_URL=...   # 0.2.0 root
export PROOF_TEMPLATE_URL=...  # 0.2.0 proof
bash scripts/07-foundation-proof/04-upgrade-root.sh
```

Confirm both markers show `0.2.0`.

## 5. Tear down the proof stacks

In each account:

```bash
bash scripts/07-foundation-proof/05-delete-proof.sh
```

Confirm:

- The SSM marker is gone
- The sandbox account is still in Nonproduction
- The landing zone and org trail remain

## Acceptance record

```text
Release bucket:
Hosted account ID:
Hosted stack ID (0.1.0):
Hosted stack ID (0.2.0):
Customer account ID:
Customer stack ID (0.1.0):
Customer stack ID (0.2.0):
Execution role name: DarkfieldFoundationExecution
```

When this record is complete, the initial multi-tenant installation boundary is proven. Next platform design work adds private network and later nested stacks behind the same environment root.
