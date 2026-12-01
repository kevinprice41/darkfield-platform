# Create the IAM administrator

Create one IAM user, `setup-admin`, and use it for the landing zone. The root user creates this user and then stops. Control Tower's service roles and IAM Identity Center come with the landing zone, so this step adds no other users and no other roles.

`setup-admin` is temporary. It has `AdministratorAccess` because [setting up a landing zone requires that managed policy](https://docs.aws.amazon.com/controltower/latest/userguide/assign-permissions.html). A second policy blocks every other action until the session used multi-factor authentication. Remove `setup-admin` after IAM Identity Center has a named administrator.

## Before you start

Finish [Set up the AWS account](01-aws-account.md). You need:

- The 12-digit account ID and the home Region.
- Root MFA already registered, and no root access keys.
- IAM access to billing activated.
- A company password manager entry ready for this user's password and MFA secret.
- An authenticator app on a company-controlled phone.

The commands for this guide are in [scripts/02-iam-administrator](scripts/02-iam-administrator). Open a script from that directory and copy it, or upload the directory to CloudShell and run the file. Each later setup guide keeps its commands in `scripts/` under the same name as its design file.

Sign in to the console as the **root user**, select the home Region, and open AWS CloudShell. Upload the script directory, then run:

```bash
bash 00-check-root.sh
```

CloudShell uses that sign-in, so the root user does not get access keys. The script stops when the caller is not `arn:aws:iam::<account-id>:root`.

If `setup-admin` already exists from an earlier pass, skip user and password creation and continue at the MFA device.

## 1. Create the user

Run [01-create-user.sh](scripts/02-iam-administrator/01-create-user.sh) in the root CloudShell session. Copy the printed password into the company vault before doing anything else. Close the session later so the secret leaves the shell history.

```bash
bash 01-create-user.sh
```

The user must change this password at the first console sign-in. No access key is created.

If `setup-admin` already exists and the script stopped before the `Initial password` line, run [01-set-password.sh](scripts/02-iam-administrator/01-set-password.sh) instead of creating the user again.

```bash
bash 01-set-password.sh
```

## 2. Require MFA

Run [02-require-mfa.sh](scripts/02-iam-administrator/02-require-mfa.sh) from the uploaded directory. It reads [setup-admin-require-mfa.json](scripts/02-iam-administrator/setup-admin-require-mfa.json) beside it. Until a sign-in includes MFA, the user can change the password and manage only that MFA device.

```bash
bash 02-require-mfa.sh
```

The expected policy ARN is `arn:aws:iam::<account-id>:policy/SetupAdminRequireMfa`.

## 3. Enroll the authenticator

Still in the root CloudShell session, run [03-create-mfa-device.sh](scripts/02-iam-administrator/03-create-mfa-device.sh). It creates the virtual device, opens a QR code, and prints the seed for the company vault.

```bash
bash 03-create-mfa-device.sh
```

Scan the QR code with the authenticator. Copy the printed seed into the company vault, then delete the QR image. If the device already exists, copy the seed and run [03-show-qr.sh](scripts/02-iam-administrator/03-show-qr.sh) instead:

```bash
pbpaste | bash 03-show-qr.sh
```

Wait for a fresh six-digit code, then run [04-enable-mfa-device.sh](scripts/02-iam-administrator/04-enable-mfa-device.sh). It prompts for that code and for the next one, then enables the device.

```bash
bash 04-enable-mfa-device.sh
```

If the codes are rejected, generate two new codes and run `04-enable-mfa-device.sh` again. If the device itself is wrong, run [05-delete-mfa-device.sh](scripts/02-iam-administrator/05-delete-mfa-device.sh), then repeat this section from `03-create-mfa-device.sh`.

## 4. Set the sign-in alias

Run [06-create-account-alias.sh](scripts/02-iam-administrator/06-create-account-alias.sh).

```bash
bash 06-create-account-alias.sh
```

If AWS reports that the alias is already taken, choose a short company suffix and run `bash 06-create-account-alias.sh your-alias`. Record the alias you saved. The IAM user sign-in URL is:

```text
https://darkfield-management.signin.aws.amazon.com/console
```

Use the account ID in that URL when the alias differs: `https://<account-id>.signin.aws.amazon.com/console`.

## 5. Leave the root session

Run [07-verify-administrator.sh](scripts/02-iam-administrator/07-verify-administrator.sh), then close the root CloudShell session with **Actions**, **Delete session**, so the password and seed are not kept in the shell.

```bash
bash 07-verify-administrator.sh
```

Expect two attached policies, `AdministratorAccess` and `SetupAdminRequireMfa`, one MFA device, and no access-key rows.

Sign out of the root user.

## 6. Sign in as the administrator

1. Open the alias URL from step 4.
2. Choose **IAM user**, enter the account ID or alias, then sign in as `setup-admin` with the vault password.
3. Set a new password when prompted and store it in the vault. Discard the initial password.
4. Enter the current authenticator code.
5. In the local terminal, run `aws login`. The browser must be signed in as `setup-admin` when you approve it. The command stores that console session as the default CLI profile.
6. Run [08-check-administrator-session.sh](scripts/02-iam-administrator/08-check-administrator-session.sh):

```bash
aws login
bash 08-check-administrator-session.sh
```

The check stops when the caller is not `arn:aws:iam::<account-id>:user/setup-admin`. A local terminal keeps using its saved login until you run `aws login` again. Signing in as root in the browser and then running `aws login` points the terminal back at root.

Add this to the setup record from the account instruction:

```text
Temporary administrator: setup-admin
Administrator MFA: virtual authenticator
Account alias:
Sign-in URL:
```

The deployment model for hosted tenants and customer installs is in [AWS deployment foundation](../../deployment-foundation/design.md). The next setup instruction is [Create the organization and security accounts](../../control-tower/runbooks/03-organizations-and-security-accounts.md). Leave the Control Tower roles `AWSControlTowerAdmin`, `AWSControlTowerCloudTrailRole`, and `AWSControlTowerStackSetRole` uncreated until [Deploy the Control Tower landing zone](../../control-tower/runbooks/04-landing-zone.md).
