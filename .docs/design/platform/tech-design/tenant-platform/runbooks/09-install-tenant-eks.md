# Install tenant edge + EKS (public ALB ingress path)

Walkthrough **step 9**. After Phase A ([08-install-tenant-platform](08-install-tenant-platform.md)), enable **`ExposureMode=public-edge`**, install DNS + ACM + **WAF/Shield baseline** (`edge-root`), then install the private EKS platform (`eks-root`). Application HTTPS enters via an internet-facing ALB created later by the AWS Load Balancer Controller from Kubernetes Ingress; the EKS API stays private.

Design: [../design-eks.md](../design-eks.md).

## Before you start

- Phase A stack `darkfield-tenant-platform` is `CREATE_COMPLETE` / `UPDATE_COMPLETE`
- Session in the **tenant account**, home Region
- Parent DNS delegation ready for `EnvironmentDomain` (or you can create the public zone and delegate NS later)
- Templates under [../iac](../iac)

```bash
export AWS_REGION=us-east-1
export AWS_DEFAULT_REGION="$AWS_REGION"
export TEMPLATE_DIR="$(cd ../iac && pwd)"
export CLIENT_ID=demo
export ENVIRONMENT_ID=sandbox
export ENVIRONMENT_DOMAIN='sandbox.demo.platform.example'
export APP_HOSTNAME="app.${ENVIRONMENT_DOMAIN}"
export EXPOSURE_MODE=public-edge
export WAF_RATE_LIMIT=2000
export ENABLE_SHIELD_ADVANCED=false
export KUBERNETES_VERSION=1.31
export RELEASE_BUCKET='your-darkfield-release-bucket'
export RELEASE_PREFIX='tenant-platform/0.2.0'
export TENANT_PLATFORM_STACK=darkfield-tenant-platform
export EDGE_STACK=darkfield-tenant-edge
export EKS_STACK=darkfield-tenant-eks
```

```bash
bash scripts/09-install-tenant-eks/00-check-prerequisites.sh
```

## 1. Ensure public-edge on the VPC

If Phase A was installed with `EXPOSURE_MODE=private`, update the tenant-platform stack to `public-edge` (IGW + public-edge default route) and wait for `UPDATE_COMPLETE`. Network also carries EKS/ECR PrivateLink endpoints and ELB subnet tags.

```bash
bash scripts/09-install-tenant-eks/01-ensure-public-edge.sh
```

## 2. Publish edge + EKS templates

```bash
bash scripts/09-install-tenant-eks/02-publish-release.sh
# exports DNS_TEMPLATE_URL, EDGE_CERTIFICATE_TEMPLATE_URL, EDGE_WAF_TEMPLATE_URL, EDGE_ROOT_TEMPLATE_URL,
# REGISTRY_TEMPLATE_URL, EKS_*_TEMPLATE_URL, EKS_ROOT_TEMPLATE_URL
```

Grant the execution role `s3:GetObject` on the release prefix if not already.

## 3. Install edge-root (DNS + ACM + WAF)

```bash
export EXECUTION_ROLE_ARN="$(aws cloudformation describe-stacks \
  --stack-name darkfield-tenant-platform-execution \
  --query "Stacks[0].Outputs[?OutputKey=='ExecutionRoleArn'].OutputValue" \
  --output text)"

bash scripts/09-install-tenant-eks/03-install-edge-root.sh
```

Record `PublicHostedZoneId`, `CertificateArn`, `AppHostname`, `WebACLArn`, `WafLogGroupName`. Delegate the public zone NS to the parent if this is a new child zone.

**Shield:** Standard protection applies automatically once the ALB exists. If `ENABLE_SHIELD_ADVANCED=true`, subscribe the account to Shield Advanced (billing) and after Ingress creates the ALB, protect the ALB ARN and the public hosted zone (see stack output `ShieldAdvancedNextStep`).

## 4. Install eks-root

```bash
bash scripts/09-install-tenant-eks/04-install-eks-root.sh
```

Creates ECR, private cluster, system/workload/admin node groups, managed add-ons (incl. Pod Identity agent, EBS CSI, Mountpoint CSI), LBC/Velero IAM + Pod Identity associations, mount + backup buckets.

## 5. Verify

```bash
bash scripts/09-install-tenant-eks/05-verify-tenant-eks.sh
```

Checks: private API config, node groups Active, LBC role/association present, mount/backup buckets exist, public-edge subnets tagged for ELB, ACM issued, **Web ACL + WAF logging present**.

## Public Ingress contract (after LBC install)

Install AWS Load Balancer Controller (Flux later) with service account `kube-system/aws-load-balancer-controller` (Pod Identity already associated). Example Ingress annotations:

```yaml
alb.ingress.kubernetes.io/scheme: internet-facing
alb.ingress.kubernetes.io/target-type: ip
alb.ingress.kubernetes.io/certificate-arn: <CertificateArn from edge-root>
alb.ingress.kubernetes.io/wafv2-acl-arn: <WebACLArn from edge-root>
alb.ingress.kubernetes.io/ssl-policy: ELBSecurityPolicy-TLS13-1-2-2021-06
alb.ingress.kubernetes.io/listen-ports: '[{"HTTPS":443}]'
alb.ingress.kubernetes.io/ssl-redirect: '443'
```

Host: `AppHostname`. After the ALB appears, create a Route 53 alias in the public zone to the ALB DNS name. Confirm the ALB shows the Web ACL association in the EC2/ELB console (or `get-web-acl-for-resource`).

## Acceptance record

```text
Tenant account ID:
ClientId:
EnvironmentId:
ExposureMode: public-edge
EnvironmentDomain:
AppHostname:
Edge stack: darkfield-tenant-edge
PublicHostedZoneId:
CertificateArn:
WebACLArn:
WafLogGroupName:
Shield Standard: automatic on ALB
Shield Advanced enabled: false / true
EKS stack: darkfield-tenant-eks
ClusterName:
ClusterEndpoint: (private)
PlatformRepositoryUri:
AppRepositoryUri:
MountBucketName:
BackupBucketName:
LoadBalancerControllerRoleArn:
System / workload / admin node groups Active: yes / yes / yes
Public-edge subnet tags kubernetes.io/role/elb=1: yes
```
