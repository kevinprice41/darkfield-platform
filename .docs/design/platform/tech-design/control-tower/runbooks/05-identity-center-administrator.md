# Create the Identity Center administrator

Assign a named company administrator through IAM Identity Center, then remove the temporary `setup-admin` IAM user. Landing zone creation already enabled Identity Center in the management account.

This step does not change the multi-tenant model. It only replaces the bootstrap identity used to build the hosted organization.

## Before you start

Finish [Deploy the Control Tower landing zone](04-landing-zone.md). You need:

- Console access as `setup-admin` (or an Identity Center user that already has AdministratorAccess)
- The person’s company email and MFA device
- Confirmation that at least two people can recover Identity Center access

## 1. Create the admin user and permission set

1. Sign in to the management account in the home Region.
2. Open **IAM Identity Center**.
3. Add a user for the cloud owner with their company email.
4. Create a permission set named `DarkfieldAdministrator` that includes the AWS managed policy `AdministratorAccess`.
5. Assign that permission set to the user on the **management account**.
6. Have the user complete the invitation, set a password in the company vault, and register MFA.
7. Confirm they can open the console through the Identity Center start URL and that `aws login` (or Identity Center CLI auth) yields their Identity Center role ARN.

Record:

```text
Identity Center start URL:
Identity Center region:
Administrator username:
Permission set: DarkfieldAdministrator
```

## 2. Remove setup-admin

Only after the named administrator can sign in and run Organizations and Control Tower read APIs:

1. Sign in as the Identity Center administrator.
2. From [scripts/05-identity-center-administrator](scripts/05-identity-center-administrator) run:

```bash
bash 01-delete-setup-admin.sh
```

3. Confirm `aws iam get-user --user-name setup-admin` returns `NoSuchEntity`.

The next instruction, [Register workload OUs and vend the sandbox](06-hosted-sandbox-account.md), creates the Nonproduction OU and the first hosted tenant account.
