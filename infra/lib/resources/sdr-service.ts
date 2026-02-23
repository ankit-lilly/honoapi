import * as path from "node:path";
import * as cdk from "aws-cdk-lib";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import * as ecs from "aws-cdk-lib/aws-ecs";
import * as ecsPatterns from "aws-cdk-lib/aws-ecs-patterns";
import * as ecrAssets from "aws-cdk-lib/aws-ecr-assets";
import * as iam from "aws-cdk-lib/aws-iam";
import type * as acm from "aws-cdk-lib/aws-certificatemanager";
import * as elbv2 from "aws-cdk-lib/aws-elasticloadbalancingv2";
import type { Construct } from "constructs";

type SdrServiceProps = {
  cluster: ecs.ICluster;
  loadBalancer: elbv2.ApplicationLoadBalancer;
  taskSecurityGroups: ec2.ISecurityGroup[];
  certificate?: acm.ICertificate;
  neptuneSecretName: string;
  neptuneSecretRegion: string;
};

export function createSdrService(
  scope: Construct,
  id: string,
  props: SdrServiceProps,
): ecsPatterns.ApplicationLoadBalancedFargateService {
  const service = new ecsPatterns.ApplicationLoadBalancedFargateService(scope, id, {
    cluster: props.cluster,
    loadBalancer: props.loadBalancer,
    publicLoadBalancer: false,
    assignPublicIp: false,
    openListener: true,
    protocol: props.certificate ? elbv2.ApplicationProtocol.HTTPS : elbv2.ApplicationProtocol.HTTP,
    listenerPort: props.certificate ? 443 : 80,
    certificate: props.certificate,
    redirectHTTP: Boolean(props.certificate),
    cpu: 256,
    memoryLimitMiB: 512,
    desiredCount: 1,
    minHealthyPercent: 100,
    taskSubnets: {
      subnetType: ec2.SubnetType.PRIVATE_ISOLATED,
    },
    securityGroups: props.taskSecurityGroups,
    taskImageOptions: {
      image: ecs.ContainerImage.fromAsset(path.join(__dirname, "../../.."), {
        platform: ecrAssets.Platform.LINUX_AMD64,
      }),
      containerPort: 3000,
      environment: {
        PORT: "3000",
        NEPTUNE_SECRET_NAME: props.neptuneSecretName,
        NEPTUNE_SECRET_REGION: props.neptuneSecretRegion,
      },
    },
  });

  service.targetGroup.configureHealthCheck({
    path: "/doc",
    healthyHttpCodes: "200",
  });

  service.taskDefinition.taskRole.addToPrincipalPolicy(
    new iam.PolicyStatement({
      actions: ["secretsmanager:GetSecretValue"],
      resources: [
        `arn:${cdk.Aws.PARTITION}:secretsmanager:${props.neptuneSecretRegion}:${cdk.Aws.ACCOUNT_ID}:secret:${props.neptuneSecretName}*`,
      ],
    }),
  );

  service.taskDefinition.taskRole.addToPrincipalPolicy(
    new iam.PolicyStatement({
      actions: [
        "neptune-db:ReadDataViaQuery",
        "neptune-db:WriteDataViaQuery",
        "neptune-db:DeleteDataViaQuery",
      ],
      resources: [
        `arn:${cdk.Aws.PARTITION}:neptune-db:${cdk.Aws.REGION}:${cdk.Aws.ACCOUNT_ID}:cluster-*/*`,
      ],
    }),
  );

  const scaling = service.service.autoScaleTaskCount({
    minCapacity: 1,
    maxCapacity: 4,
  });

  scaling.scaleOnCpuUtilization("CpuTargetTracking", {
    targetUtilizationPercent: 60,
  });

  scaling.scaleOnMemoryUtilization("MemoryTargetTracking", {
    targetUtilizationPercent: 70,
  });

  return service;
}
