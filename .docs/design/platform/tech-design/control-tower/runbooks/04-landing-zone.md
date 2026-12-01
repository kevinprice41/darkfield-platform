# Deploy the Control Tower landing zone

Create the Control Tower service roles in the management account, then deploy the Darkfield landing zone with CloudFormation. This governs the home Region and turns on Identity Center, central logging, Config, and security roles. Organization-wide Backup stays off until recovery requirements exist.

Hosted multi-tenant accounts can only be vendored after this landing zone is healthy. Customer installs still do not use it.

## Before you start

Finish [Create the organization and security accounts](03-organizations-and-security-accounts.md). You need:

- `setup-admin` session in the home Region
- Log archive account ID and audit account ID
- Templates in [../iac](../iac)

Commands live in [scripts/04-landing-zone](scripts/04-landing-zone).

```bash
export AWS_REGION=us-east-1
export AWS_DEFAULT_REGION="$AWS_REGION"
export LOG_ARCHIVE_ACCOUNT_ID='123456789012'
export AUDIT_ACCOUNT_ID='210987654321'
bash scripts/03-organizations-and-security-accounts/00-check-administrator.sh
```

## 1. Create Control Tower service roles

Run [01-create-control-tower-roles.sh](scripts/04-landing-zone/01-create-control-tower-roles.sh) from the script directory so the JSON trust files resolve:

```bash
cd scripts/04-landing-zone
bash 01-create-control-tower-roles.sh
```

Creates under `/service-role/`:

| Role | Assumed by |
| --- | --- |
| `AWSControlTowerAdmin` | `controltower.amazonaws.com` |
| `AWSControlTowerCloudTrailRole` | `cloudtrail.amazonaws.com` |
| `AWSControlTowerStackSetRole` | `cloudformation.amazonaws.com` |

## 2. Review the landing zone change set

Point `TEMPLATE_DIR` at the CloudFormation directory, then run [02-create-landing-zone-changeset.sh](scripts/04-landing-zone/02-create-landing-zone-changeset.sh):

```bash
export TEMPLATE_DIR="$(cd ../iac && pwd)"
bash scripts/04-landing-zone/02-create-landing-zone-changeset.sh
```

Inspect the change set before executing. The stack name is `darkfield-hosted-landing-zone`.

## 3. Execute and wait

```bash
bash scripts/04-landing-zone/03-execute-landing-zone.sh
```

Landing zone creation can take about an hour. The script waits for the CloudFormation stack, then polls Control Tower until the landing zone reports `ACTIVE`.

## 4. Verify

```bash
bash scripts/04-landing-zone/04-verify-landing-zone.sh
```

Record:

```text
Landing zone ARN:
Home Region:
```

The next instruction, [Create the Identity Center administrator](05-identity-center-administrator.md), assigns a named person and retires `setup-admin`.
