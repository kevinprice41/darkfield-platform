# Create the organization and security accounts

Turn `darkfield-management` into an AWS Organization and create the two shared accounts Control Tower needs in a Security OU. This is the first hosted multi-tenant step: every later hosted tenant account hangs off this organization. Customer installs never join this organization.

Read [AWS deployment foundation](../../deployment-foundation/design.md) for the ownership model. Finish [Create the IAM administrator](../../management-account/runbooks/02-iam-administrator.md) first.

## Before you start

You need:

- A local or CloudShell session signed in as `setup-admin` (run `aws login` if needed).
- The home Region from the account setup record (default `us-east-1`).
- Two company distribution-list emails that are **not** the management root email and are unique across all AWS accounts:
  - Log archive, for example `aws-log-archive@your-domain`
  - Audit, for example `aws-audit@your-domain`

Commands live in [scripts/03-organizations-and-security-accounts](scripts/03-organizations-and-security-accounts). Export the home Region for every command in this guide:

```bash
export AWS_REGION=us-east-1
export AWS_DEFAULT_REGION="$AWS_REGION"
bash 00-check-administrator.sh
```

## Multi-tenant checkpoint

| After this guide | Still missing |
| --- | --- |
| Darkfield owns an organization | Control Tower landing zone |
| Security OU holds audit + log archive | Workload OUs and tenant accounts |
| Customer accounts stay outside this org | Proof release install |

## 1. Enable Organizations

Run [01-create-organization.sh](scripts/03-organizations-and-security-accounts/01-create-organization.sh):

```bash
bash 01-create-organization.sh
```

The script enables all features, prints the organization ID and root ID, and stops if an organization already exists so you can continue from the printed values.

Record:

```text
Organization ID:
Root ID:
```

## 2. Create the Security OU

Run [02-create-security-ou.sh](scripts/03-organizations-and-security-accounts/02-create-security-ou.sh):

```bash
bash 02-create-security-ou.sh
```

Record:

```text
Security OU ID:
```

## 3. Create the log archive and audit accounts

Set the mailbox addresses, then run [03-create-security-accounts.sh](scripts/03-organizations-and-security-accounts/03-create-security-accounts.sh):

```bash
export LOG_ARCHIVE_EMAIL='aws-log-archive@your-domain'
export AUDIT_EMAIL='aws-audit@your-domain'
bash 03-create-security-accounts.sh
```

Account creation is asynchronous. The script polls until both accounts are `SUCCEEDED`, moves them into the Security OU, and prints their 12-digit IDs.

Record:

```text
Log archive account ID:
Audit account ID:
Log archive email:
Audit email:
```

## 4. Verify the tree

Run [04-verify-security-accounts.sh](scripts/03-organizations-and-security-accounts/04-verify-security-accounts.sh):

```bash
bash 04-verify-security-accounts.sh
```

Expected result: Organizations reports all features, the Security OU lists exactly the log archive and audit accounts, and `aws controltower list-landing-zones` still returns no landing zone.

The next instruction, [Deploy the Control Tower landing zone](04-landing-zone.md), creates the Control Tower service roles and deploys [landing-zone.yaml](../iac/landing-zone.yaml).
