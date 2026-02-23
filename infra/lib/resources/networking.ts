import * as ec2 from "aws-cdk-lib/aws-ec2";
import type { Construct } from "constructs";

type NetworkingProps = {
  vpcId: string;
  taskSharedSecurityGroupId: string;
};

export type Networking = {
  vpc: ec2.IVpc;
  appTaskSecurityGroup: ec2.SecurityGroup;
  sharedTaskSecurityGroup: ec2.ISecurityGroup;
};

export function createNetworking(scope: Construct, props: NetworkingProps): Networking {
  const vpc = ec2.Vpc.fromLookup(scope, "ExistingVpc", {
    vpcId: props.vpcId,
  });

  const appTaskSecurityGroup = new ec2.SecurityGroup(scope, "AppTaskSecurityGroup", {
    vpc,
    description: "App task security group for internal ingress",
    allowAllOutbound: true,
  });

  const sharedTaskSecurityGroup = ec2.SecurityGroup.fromSecurityGroupId(
    scope,
    "SharedTaskSecurityGroup",
    props.taskSharedSecurityGroupId,
    { mutable: true },
  );

  return {
    vpc,
    appTaskSecurityGroup,
    sharedTaskSecurityGroup,
  };
}
