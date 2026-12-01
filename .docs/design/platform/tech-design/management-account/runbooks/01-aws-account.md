# Set up the AWS account

Create the standalone AWS account that later setup instructions use as the Darkfield management account. This instruction creates that account, protects its root user, and records the details the next instruction needs. The next instruction creates the IAM administrator. Organizations, IAM Identity Center, and Control Tower follow that.

Use [Sign up for AWS (advanced)](https://docs.aws.amazon.com/accounts/latest/reference/getting-started.html). That path creates a standalone account whose Region, identity, and billing you control. The newer project-based sign-up preconfigures an organization and a limited service set, so it is the wrong starting point for this platform.

## Before you start

Collect these from the company, not from a personal account:

| Item | Use |
| --- | --- |
| Account name | `darkfield-management`. This name appears on invoices and in the Organizations console. |
| Root email | A company distribution list, such as `aws-management@your-domain`. The address is the root user's sign-in name and the recovery address. At least two people must be able to read it. |
| Phone number | A company number that can receive SMS during sign-up and later account recovery. |
| Payment method | A company card or invoicing method. AWS requires a payment method before the account can activate. |
| Password manager | A company vault entry for the root password, shared with the cloud owner. |
| MFA device | A hardware security key or passkey for the root user. A phone authenticator app is acceptable when a hardware key is not available yet. |
| Home Region | The Region where the later landing zone will live. Use `us-east-1` unless the company has already chosen another Region. |

Keep the root email and phone under company control. An address or number tied to one employee becomes a recovery problem when that person leaves.

## 1. Create the account

1. Open [Sign up for AWS (advanced)](https://docs.aws.amazon.com/accounts/latest/reference/getting-started.html) and start sign-up from that page.
2. Enter the root email and the account name `darkfield-management`. Choose **Verify email address**.
3. Enter the code sent to the distribution list and choose **Verify**.
4. Set the root password in the company password manager, then enter it and choose **Continue**. Use a unique password of at least 8 characters that mixes three of the following: uppercase, lowercase, numbers, and symbols. It must differ from the account name and the email address.
5. Choose the **Business** account plan and enter the company contact information, including the company phone number.
6. Read the [AWS Customer Agreement](https://aws.amazon.com/agreement/), then accept it and continue.
7. Enter the company payment method. Use a separate billing address when the card's billing address differs from the contact address.
8. Confirm the phone number. Choose **Send SMS**, enter the code, and continue.
9. Select the **Basic** support plan unless the company already has a paid AWS Support agreement. The support plan can change later.
10. Choose **Complete sign up**.

AWS sends an activation message to the root email. Activation usually finishes within a few minutes and can take up to 24 hours. Wait for that message before signing in.

## 2. Sign in and record the account

1. Open the [AWS Management Console](https://console.aws.amazon.com/) and sign in as **Root user** with the distribution-list email and the password from the vault.
2. In the account menu, copy the 12-digit account ID.
3. In the Region selector, choose the home Region from the table above and leave it selected.

Write the account ID, account name, root email, and home Region into the setup record at the end of this instruction.

## 3. Protect the root user

Stay signed in as root. [AWS requires MFA on the root user](https://docs.aws.amazon.com/IAM/latest/UserGuide/enable-mfa-for-root.html) for every account.

1. Open the account menu and choose **Security credentials**.
2. Under **Multi-factor authentication (MFA)**, choose **Assign MFA device**.
3. Register a passkey or hardware security key. When neither is available, register an authenticator app and store its setup secret in the same vault entry as the root password.
4. On the same Security credentials page, confirm **Access keys** is empty. Leave it empty. The root user does not get access keys.
5. Confirm the account email and phone number on the [Account](https://console.aws.amazon.com/billing/home#/account) page are the company values used at sign-up. Root recovery uses those two values when the MFA device is lost.

Stay signed in as root for the account contacts and budget below. The next instruction uses this same root session to create the IAM administrator. After that user exists, sign out. Return to the root user only for a task that AWS still requires the root user to perform.

## 4. Let administrators see billing

IAM users cannot open billing pages until the root user allows it.

1. As root, open **Account**.
2. Find **IAM user and role access to Billing information** and choose **Edit**.
3. Select **Activate IAM Access** and choose **Update**.

Activating access does not by itself grant anyone billing permission. The temporary administrator in the next step receives that permission through an attached policy.

## 5. Name the account for operators

Signed in as root, in the home Region:

1. Open **Account** and add three alternate contacts, using company distribution lists:
   - **Billing** receives invoices and payment notices.
   - **Operations** receives operational notices about this account.
   - **Security** receives security notices about this account.
2. Open [Budgets](https://console.aws.amazon.com/billing/home#/budgets) and create a monthly cost budget of `$25`. Alert the billing contact at 50 percent forecasted and at 100 percent actual. Raise the amount when the company sets a real threshold. The alert is a notice, and it does not stop spending.

The account alias and the IAM administrator are created by the next instruction.

## 6. Check the finished account

Signed in as root, confirm each line:

| Check | Expected result |
| --- | --- |
| Account ID | 12 digits, recorded below |
| Account name | `darkfield-management` |
| Root email | Company distribution list |
| Root MFA | Passkey, security key, or authenticator app assigned |
| Root access keys | None |
| IAM billing access | Activated |
| Alternate contacts | Billing, operations, and security |
| Budget | Monthly cost budget with an email alert |
| Home Region | Selected in the console and recorded below |
| Organizations | Not enabled |
| Control Tower | Not enabled |

## Setup record

Copy this into the company vault with the account. Leave the password and MFA secret in the vault, out of this repository.

```text
Account name:
Account ID:
Account alias:
Root email:
Home Region:
Root MFA type:
Billing contact:
Operations contact:
Security contact:
Support plan:
```

The next instruction, [Create the IAM administrator](02-iam-administrator.md), starts from this record and creates the user that will set up the landing zone. The full ordered walkthrough is in [../../README.md](../../README.md).
