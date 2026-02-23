import * as cdk from "aws-cdk-lib";
import type { Construct } from "constructs";
import * as ecs from "aws-cdk-lib/aws-ecs";
import * as acm from "aws-cdk-lib/aws-certificatemanager";
import { createSdrService } from "./resources/sdr-service";
import { createInternalAlb } from "./resources/internal-alb";
import { createNetworking } from "./resources/networking";

export class SdrAppEcsStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const vpcId = this.node.tryGetContext("vpcId") as string | undefined;
    const taskSharedSecurityGroupId = this.node.tryGetContext("taskSharedSecurityGroupId") as
      | string
      | undefined;
    const neptuneSecretName =
      (this.node.tryGetContext("neptuneSecretName") as string | undefined) ?? "sdrneptunecreds";
    const neptuneSecretRegion =
      (this.node.tryGetContext("neptuneSecretRegion") as string | undefined) ?? "us-east-2";
    const certificateId = this.node.tryGetContext("certificateId") as string | undefined;

    if (!vpcId) {
      throw new Error("Missing required CDK context: vpcId");
    }

    if (!taskSharedSecurityGroupId) {
      throw new Error("Missing required CDK context: taskSharedSecurityGroupId");
    }

    const certificateArn = certificateId
      ? `arn:${cdk.Aws.PARTITION}:acm:${this.region}:${this.account}:certificate/${certificateId}`
      : undefined;
    const certificate = certificateArn
      ? acm.Certificate.fromCertificateArn(this, "InternalAlbCertificate", certificateArn)
      : undefined;

    const networking = createNetworking(this, {
      vpcId,
      taskSharedSecurityGroupId,
    });

    const cluster = new ecs.Cluster(this, "SdrCluster", {
      vpc: networking.vpc,
      containerInsightsV2: ecs.ContainerInsights.ENABLED,
    });

    const internalAlb = createInternalAlb(this, "InternalAlb", {
      vpc: networking.vpc,
    });

    const service = createSdrService(this, "SdrService", {
      cluster,
      loadBalancer: internalAlb,
      taskSecurityGroups: [networking.appTaskSecurityGroup, networking.sharedTaskSecurityGroup],
      certificate,
      neptuneSecretName,
      neptuneSecretRegion,
    });

    new cdk.CfnOutput(this, "InternalAlbDns", {
      description: "Internal ALB DNS (reachable via VPN/internal routing)",
      value: service.loadBalancer.loadBalancerDnsName,
    });

    new cdk.CfnOutput(this, "InternalAlbUrl", {
      description: "Base URL for internal API access",
      value: certificate
        ? `https://${service.loadBalancer.loadBalancerDnsName}`
        : `http://${service.loadBalancer.loadBalancerDnsName}`,
    });

    new cdk.CfnOutput(this, "InternalScalarUrl", {
      description: "Scalar docs URL on internal ALB",
      value: certificate
        ? `https://${service.loadBalancer.loadBalancerDnsName}/scalar`
        : `http://${service.loadBalancer.loadBalancerDnsName}/scalar`,
    });
  }
}
