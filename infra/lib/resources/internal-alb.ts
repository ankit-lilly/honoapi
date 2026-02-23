import * as ec2 from "aws-cdk-lib/aws-ec2";
import * as elbv2 from "aws-cdk-lib/aws-elasticloadbalancingv2";
import type { Construct } from "constructs";

type InternalAlbProps = {
  vpc: ec2.IVpc;
};

export function createInternalAlb(
  scope: Construct,
  id: string,
  props: InternalAlbProps,
): elbv2.ApplicationLoadBalancer {
  const albSubnets = pickOneSubnetPerAz(
    props.vpc.selectSubnets({ subnetType: ec2.SubnetType.PRIVATE_ISOLATED }).subnets,
  );

  if (albSubnets.length < 2) {
    throw new Error("Need at least two isolated subnets in different AZs for internal ALB");
  }

  return new elbv2.ApplicationLoadBalancer(scope, id, {
    vpc: props.vpc,
    internetFacing: false,
    vpcSubnets: {
      subnets: albSubnets,
    },
  });
}

function pickOneSubnetPerAz(subnets: ec2.ISubnet[]): ec2.ISubnet[] {
  const uniqueByAz = new Map<string, ec2.ISubnet>();

  for (const subnet of subnets) {
    if (!uniqueByAz.has(subnet.availabilityZone)) {
      uniqueByAz.set(subnet.availabilityZone, subnet);
    }
  }

  return [...uniqueByAz.values()];
}
